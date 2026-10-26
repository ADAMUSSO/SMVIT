// swiftc -D DEBUG <scanner>/LudoScanConnection.swift main.swift -o /tmp/ludo-native-tests
// Without arguments: parser + binary export checks. With a QR URL: foreground upload probe.
import Foundation

func expectFailure(_ body: () throws -> Void) {
    do { try body(); fatalError("Expected rejection") }
    catch { }
}

let origin = "https://hlavicky.example"
let token = "abcdefghijklmnopqrstuv"
let good = URL(string: "\(origin)/sken.html?token=\(token)")!
let connection = try LudoScanConnection.parse(good, allowedOrigins: [origin])
precondition(connection.endpoint().absoluteString == "\(origin)/api/scan/\(token)")
precondition(connection.endpoint("model").absoluteString == "\(origin)/api/scan/\(token)/model")
let invoked = URL(string: "https://appclip.apple.com/id?p=sk.example.Clip&token=\(token)&apiBaseUrl=https%3A%2F%2Fhlavicky.example%2Fapi")!
let card = try LudoScanConnection.parse(URL(string: "\(origin)/app-clip?token=\(token)")!, allowedOrigins: [origin])
precondition(card.apiBaseURL == connection.apiBaseURL)
let invocation = try LudoScanConnection.parse(invoked, allowedOrigins: [origin])
precondition(invocation.token == token)
for bad in ["http://hlavicky.example/sken.html?token=\(token)",
            "https://user:password@hlavicky.example/sken.html?token=\(token)",
            "\(good.absoluteString)&token=other", "\(good.absoluteString)#fragment",
            "\(origin)/sken.html?token=short", "\(origin)/unrelated?token=\(token)",
            "\(good.absoluteString)&apiBaseUrl=https://untrusted.example/api",
            "\(good.absoluteString)&apiBaseUrl=https://hlavicky.example/not-api"] {
    expectFailure { _ = try LudoScanConnection.parse(URL(string: bad)!, allowedOrigins: [origin]) }
}
expectFailure { _ = try LudoScanConnection.parse(good, allowedOrigins: []) }
precondition(LudoScanConnection.privateIPv4("192.168.100.134"))
precondition(!LudoScanConnection.privateIPv4("192.168.100.999"))
precondition(!LudoScanConnection.privateIPv4("8.8.8.8"))
#if DEBUG
_ = try LudoScanConnection.parse(URL(string: "https://192.168.100.134/sken.html?token=\(token)")!, allowedOrigins: [])
#else
expectFailure { _ = try LudoScanConnection.parse(URL(string: "https://192.168.100.134/sken.html?token=\(token)")!, allowedOrigins: []) }
#endif

// Match SDK interleaving: padded XYZ and normal, with unrelated trailing data.
var raw = Data(count: 120 * 48)
raw.withUnsafeMutableBytes { (bytes: UnsafeMutableRawBufferPointer) in
    for i in 0..<120 {
        for (offset, value) in [(0, Float(i) / 1000), (4, Float(0.1)), (8, Float(0.3)),
                                (16, Float(0)), (20, Float(0)), (24, Float(1))] {
            bytes.storeBytes(of: value, toByteOffset: i * 48 + offset, as: Float.self)
        }
    }
}
let ply = try LudoPLY.encode(raw, count: 120, stride: 48, positionOffset: 0, normalOffset: 16)
let marker = Data("end_header\n".utf8)
let headerEnd = ply.range(of: marker)!.upperBound
precondition(ply.count == headerEnd + 120 * 24)
let lastX = ply.withUnsafeBytes { $0.loadUnaligned(fromByteOffset: headerEnd + 119 * 24, as: Float.self) }
precondition(abs(lastX - 0.119) < 0.00001)
expectFailure { _ = try LudoPLY.encode(raw, count: 120, stride: 48, positionOffset: 44, normalOffset: 16) }
raw.withUnsafeMutableBytes { $0.storeBytes(of: Float.nan, as: Float.self) }
expectFailure { _ = try LudoPLY.encode(raw, count: 120, stride: 48, positionOffset: 0, normalOffset: 16) }
print("PASS: invocation parser, backend allowlist, token, endpoints and PLY encoder")

if CommandLine.arguments.count > 1 {
    let actual = try LudoScanConnection.parse(URL(string: CommandLine.arguments[1])!, allowedOrigins: [])
    let client = LudoScanClient()
    var finished = false
    var failure: Error?
    client.player(actual) { result in
        switch result {
        case .failure(let error): failure = error; finished = true
        case .success(let player):
            precondition(!player.submitted)
            client.upload(ply, to: actual) { result in
                switch result {
                case .failure(let error): failure = error
                case .success(let count):
                    precondition(count == 120)
                    print("PASS: URLSession fetched player and uploaded Swift PLY; backend acknowledged 120 points")
                }
                finished = true
            }
        }
    }
    let deadline = Date().addingTimeInterval(150)
    while !finished && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.1)) }
    client.close()
    if let failure = failure { fatalError(failure.localizedDescription) }
    precondition(finished, "Native upload timed out")
}
