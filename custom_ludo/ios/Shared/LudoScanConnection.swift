import Foundation
import Security

enum LudoScanError: LocalizedError {
    case message(String)
    var errorDescription: String? {
        if case let .message(text) = self { return text }
        return nil
    }
}

/// Shared by the full scanner and App Clip. Tokens stay in memory, not UserDefaults.
struct LudoScanConnection {
    let token: String
    let apiBaseURL: URL

    var origin: String {
        var parts = URLComponents(url: apiBaseURL, resolvingAgainstBaseURL: false)!
        parts.path = ""
        parts.query = nil
        return parts.url!.absoluteString
    }

    static func parse(_ url: URL, allowedOrigins: [String]) throws -> LudoScanConnection {
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.scheme == "https", parts.host != nil, parts.user == nil,
              parts.password == nil, parts.fragment == nil else {
            throw LudoScanError.message("Vlož celý HTTPS odkaz zo skenovacej stránky.")
        }
        let query = parts.queryItems ?? []
        guard query.filter({ $0.name == "token" }).count == 1,
              let token = query.first(where: { $0.name == "token" })?.value,
              token.range(of: "^[A-Za-z0-9_-]{16,128}$", options: .regularExpression) != nil,
              query.filter({ $0.name == "apiBaseUrl" }).count <= 1 else {
            throw LudoScanError.message("Odkaz nemá platný token hráča.")
        }
        var apiParts: URLComponents
        if let value = query.first(where: { $0.name == "apiBaseUrl" })?.value,
           let parsed = URLComponents(string: value) {
            apiParts = parsed
        } else {
            guard ["/sken.html", "/app-clip"].contains(parts.path) else {
                throw LudoScanError.message("Neznámy skenovací odkaz.")
            }
            apiParts = parts
            apiParts.path = "/api"
            apiParts.query = nil
        }
        guard apiParts.scheme == "https", apiParts.host != nil,
              apiParts.user == nil, apiParts.password == nil,
              apiParts.query == nil, apiParts.fragment == nil,
              apiParts.path == "/api", let apiURL = apiParts.url else {
            throw LudoScanError.message("Odkaz obsahuje neplatnú adresu backendu.")
        }
        let connection = LudoScanConnection(token: token, apiBaseURL: apiURL)
        var allowed = allowedOrigins.contains(connection.origin)
        #if DEBUG
        // Development is restricted to private IPv4 addresses. TLS is still validated.
        allowed = allowed || privateIPv4(apiParts.host ?? "")
        #endif
        guard allowed else {
            throw LudoScanError.message("Tento server nie je povolený v konfigurácii aplikácie.")
        }
        return connection
    }

    static func privateIPv4(_ host: String) -> Bool {
        let pieces = host.split(separator: ".", omittingEmptySubsequences: false)
        guard pieces.count == 4 else { return false }
        let values = pieces.compactMap { UInt8($0) }
        guard values.count == 4 else { return false }
        return values[0] == 10 || (values[0] == 192 && values[1] == 168) ||
            (values[0] == 172 && (16...31).contains(values[1]))
    }

    func endpoint(_ suffix: String = "") -> URL {
        let base = apiBaseURL.appendingPathComponent("scan").appendingPathComponent(token)
        return suffix.isEmpty ? base : base.appendingPathComponent(suffix)
    }
}

struct LudoScanPlayer: Decodable {
    let name: String
    let expiresAt: Double
    let submitted: Bool
}

private struct LudoUploadResponse: Decodable {
    let status: String
    let vertices: Int
}

final class LudoScanClient: NSObject, URLSessionDelegate, URLSessionTaskDelegate {
    private lazy var session = URLSession(configuration: .ephemeral, delegate: self, delegateQueue: nil)

    func close() { session.invalidateAndCancel() }

    func player(_ connection: LudoScanConnection, completion: @escaping (Result<LudoScanPlayer, Error>) -> Void) {
        var request = URLRequest(url: connection.endpoint())
        request.timeoutInterval = 30
        request.cachePolicy = .reloadIgnoringLocalCacheData
        session.dataTask(with: request) { data, response, error in
            let result: Result<LudoScanPlayer, Error> = Self.decode(data, response, error)
            DispatchQueue.main.async { completion(result) }
        }.resume()
    }

    func upload(_ data: Data, to connection: LudoScanConnection, completion: @escaping (Result<Int, Error>) -> Void) {
        var request = URLRequest(url: connection.endpoint("model"))
        request.httpMethod = "POST"
        request.setValue("application/octet-stream", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 120
        session.uploadTask(with: request, from: data) { data, response, error in
            let decoded: Result<LudoUploadResponse, Error> = Self.decode(data, response, error)
            let result = decoded.flatMap { body -> Result<Int, Error> in
                guard body.status == "scan_received", body.vertices > 0 else {
                    return .failure(LudoScanError.message("Server nepotvrdil uloženie skenu."))
                }
                return .success(body.vertices)
            }
            DispatchQueue.main.async { completion(result) }
        }.resume()
    }

    private static func decode<T: Decodable>(_ data: Data?, _ response: URLResponse?, _ error: Error?) -> Result<T, Error> {
        if let error = error { return .failure(error) }
        guard let response = response as? HTTPURLResponse, let data = data else {
            return .failure(LudoScanError.message("Server neodpovedal. Skontroluj Wi-Fi a HTTPS adresu."))
        }
        guard (200...299).contains(response.statusCode) else {
            let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            return .failure(LudoScanError.message(body?["error"] as? String ?? "Server odmietol požiadavku (\(response.statusCode))."))
        }
        do { return .success(try JSONDecoder().decode(T.self, from: data)) }
        catch { return .failure(LudoScanError.message("Server vrátil neplatnú odpoveď.")) }
    }

    // Never forward a player token or scan through a redirect.
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }

    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge,
                    completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        #if DEBUG
        // Only the bundled public development certificate can anchor local TLS trust.
        // Release always uses the operating system's standard trust store.
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
           LudoScanConnection.privateIPv4(challenge.protectionSpace.host),
           let trust = challenge.protectionSpace.serverTrust,
           let path = Bundle.main.url(forResource: "LudoDevelopmentCertificate", withExtension: "cer"),
           let bytes = try? Data(contentsOf: path),
           let certificate = SecCertificateCreateWithData(nil, bytes as CFData) {
            SecTrustSetPolicies(trust, SecPolicyCreateSSL(true, challenge.protectionSpace.host as CFString))
            SecTrustSetAnchorCertificates(trust, [certificate] as CFArray)
            SecTrustSetAnchorCertificatesOnly(trust, true)
            if SecTrustEvaluateWithError(trust, nil) {
                completionHandler(.useCredential, URLCredential(trust: trust))
                return
            }
            completionHandler(.cancelAuthenticationChallenge, nil)
            return
        }
        #endif
        completionHandler(.performDefaultHandling, nil)
    }
}

/// Compact, untextured point cloud in metres. Does not claim to be a closed mesh.
enum LudoPLY {
    static func encode(_ source: Data, count: Int, stride: Int, positionOffset: Int, normalOffset: Int) throws -> Data {
        guard (100...350_000).contains(count), stride >= 24,
              positionOffset >= 0, normalOffset >= 0,
              positionOffset <= stride - 12, normalOffset <= stride - 12,
              source.count / stride >= count else {
            throw LudoScanError.message("Sken má neúplné dáta alebo nepodporovaný počet bodov.")
        }
        let header = "ply\nformat binary_little_endian 1.0\nelement vertex \(count)\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nend_header\n"
        var body = Data(count: count * 24)
        try source.withUnsafeBytes { (input: UnsafeRawBufferPointer) in
            try body.withUnsafeMutableBytes { (output: UnsafeMutableRawBufferPointer) in
                for point in 0..<count {
                    for (group, offset) in [positionOffset, normalOffset].enumerated() {
                        for component in 0..<3 {
                            let value = input.loadUnaligned(fromByteOffset: point * stride + offset + component * 4, as: Float.self)
                            guard value.isFinite else { throw LudoScanError.message("Sken obsahuje neplatné body. Naskenuj sa znova.") }
                            output.storeBytes(of: value.bitPattern.littleEndian, toByteOffset: point * 24 + group * 12 + component * 4, as: UInt32.self)
                        }
                    }
                }
            }
        }
        var data = Data(header.utf8)
        data.append(body)
        return data
    }
}
