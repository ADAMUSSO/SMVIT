//
//  ViewController.swift
//  StandardCyborgExample
//
//  Copyright © 2019 Standard Cyborg. All rights reserved.
//

import StandardCyborgUI
import StandardCyborgFusion
import UIKit
import AVFoundation

class ViewController: UIViewController {
    @IBOutlet private weak var showScanButton: UIButton!
        
    private var lastScene: SCScene?
    private var lastSceneDate: Date?
    private var lastSceneThumbnail: UIImage?
    private var scenePreviewVC: ScenePreviewViewController?
    var pendingLudoURL: URL?
    private let ludoClient = LudoScanClient()
    private var ludoConnection: LudoScanConnection?
    private var ludoPlayer: LudoScanPlayer?
    private var ludoBusy = false
    private let ludoButton = UIButton(type: .system)
    
    private lazy var documentsURL = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first!
    private lazy var sceneGltfURL = documentsURL.appendingPathComponent("scene.gltf")
    private lazy var sceneThumbnailURL = documentsURL.appendingPathComponent("scene.png")

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    
    private let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter
    }()
    

    
    // MARK: - Lifecycle
    
    override func viewDidLoad() {
        super.viewDidLoad()
        showScanButton.layer.borderColor = UIColor.white.cgColor
        showScanButton.imageView?.contentMode = .scaleAspectFill
        
        loadScene()
        #if APPCLIP
        ludoButton.setTitle("Odoslať sken", for: .normal)
        #else
        ludoButton.setTitle("Hlavičky", for: .normal)
        #endif
        ludoButton.setTitleColor(.white, for: .normal)
        ludoButton.titleLabel?.font = .boldSystemFont(ofSize: 17)
        ludoButton.backgroundColor = .darkGray
        ludoButton.layer.cornerRadius = 10
        ludoButton.addTarget(self, action: #selector(showLudoMenu), for: .touchUpInside)
        ludoButton.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(ludoButton)
        NSLayoutConstraint.activate([
            ludoButton.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -20),
            ludoButton.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 14),
            ludoButton.widthAnchor.constraint(greaterThanOrEqualToConstant: 110),
            ludoButton.heightAnchor.constraint(equalToConstant: 44)
        ])
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if let url = pendingLudoURL, presentedViewController == nil, !ludoBusy {
            pendingLudoURL = nil
            connectToLudo(url)
        }
    }

    deinit { ludoClient.close() }
    
    // MARK: - User Interaction
    
    @IBAction private func startScanning(_ sender: UIButton) {
        #if targetEnvironment(simulator)
        let alert = UIAlertController(title: "Simulator Unsupported", message: "There is no depth camera available on the iOS Simulator. Please build and run on an iOS device with TrueDepth", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default, handler: nil))
        present(alert, animated: true)
        #else
        guard AVCaptureDevice.default(.builtInTrueDepthCamera, for: .video, position: .front) != nil else {
            ludoMessage("Kamera nie je podporovaná", "Tento skener potrebuje prednú kameru TrueDepth. Na webe môžeš použiť tri fotografie.")
            return
        }
        let scanningVC = ScanningViewController()
        scanningVC.delegate = self
        scanningVC.generatesTexturedMeshes = true
        scanningVC.modalPresentationStyle = .fullScreen
        present(scanningVC, animated: true)
        #endif
    }
    
    @IBAction private func showScan(_ sender: UIButton) {
        guard let scScene = lastScene else { return }
        
        let vc = ScenePreviewViewController(scScene: scScene)
        vc.leftButton.addTarget(self, action: #selector(deletePreviewedSceneTapped), for: UIControl.Event.touchUpInside)
        vc.rightButton.addTarget(self, action: #selector(dismissPreviewedScanTapped), for: UIControl.Event.touchUpInside)
        vc.leftButton.setTitle("Delete", for: UIControl.State.normal)
        vc.rightButton.setTitle("Dismiss", for: UIControl.State.normal)
        vc.leftButton.backgroundColor = UIColor(named: "DestructiveAction")
        vc.rightButton.backgroundColor = UIColor(named: "DefaultAction")
        vc.modalPresentationStyle = UIModalPresentationStyle.fullScreen
        scenePreviewVC = vc
        present(vc, animated: true)
    }
        
    @objc private func deletePreviewedSceneTapped() {
        deleteScene()
        dismiss(animated: true)
    }
    
    @objc private func dismissPreviewedScanTapped() {
        dismiss(animated: false)
    }
    
    @objc private func savePreviewedSceneTapped() {
        saveScene(scene: scenePreviewVC!.scScene, thumbnail: scenePreviewVC?.renderedSceneImage)
        dismiss(animated: true)
    }
    
    // MARK: - Scene I/O

    @objc private func showLudoMenu() {
        guard !ludoBusy else { return }
        #if APPCLIP
        // Invocation supplies the player; the customer never needs to paste a URL.
        confirmLudoUpload()
        #else
        let menu = UIAlertController(title: "Hlavičky", message: ludoPlayer.map { "Hráč: \($0.name)" } ?? "Pripoj hráča odkazom zo skenovacej stránky.", preferredStyle: .actionSheet)
        menu.addAction(UIAlertAction(title: "Pripojiť hráča odkazom", style: .default) { [weak self] _ in self?.pasteLudoURL() })
        if lastScene?.pointCloud != nil, ludoConnection != nil {
            menu.addAction(UIAlertAction(title: "Odoslať do Hlavičiek", style: .default) { [weak self] _ in self?.confirmLudoUpload() })
        }
        menu.addAction(UIAlertAction(title: "Zrušiť", style: .cancel))
        menu.popoverPresentationController?.sourceView = ludoButton
        menu.popoverPresentationController?.sourceRect = ludoButton.bounds
        present(menu, animated: true)
        #endif
    }

    private func pasteLudoURL() {
        let alert = UIAlertController(title: "Odkaz hráča", message: "Vlož celý odkaz otvorený z QR kódu v konfigurátore.", preferredStyle: .alert)
        alert.addTextField { field in
            field.placeholder = "https://…/sken.html?token=…"
            field.keyboardType = .URL
            field.autocapitalizationType = .none
            field.autocorrectionType = .no
        }
        alert.addAction(UIAlertAction(title: "Zrušiť", style: .cancel))
        alert.addAction(UIAlertAction(title: "Pripojiť", style: .default) { [weak self, weak alert] _ in
            guard let value = alert?.textFields?.first?.text?.trimmingCharacters(in: .whitespacesAndNewlines),
                  let url = URL(string: value) else { return }
            self?.connectToLudo(url)
        })
        present(alert, animated: true)
    }

    func connectToLudo(_ url: URL) {
        guard isViewLoaded, presentedViewController == nil, !ludoBusy else { pendingLudoURL = url; return }
        do {
            let origins = Bundle.main.object(forInfoDictionaryKey: "LudoAllowedBackendOrigins") as? [String] ?? []
            let connection = try LudoScanConnection.parse(url, allowedOrigins: origins)
            let alert = UIAlertController(title: "Pripojiť hráča?", message: "Načítame údaje hráča zo servera \(connection.origin). Sken odošleme až po tvojom súhlase.", preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Zrušiť", style: .cancel))
            alert.addAction(UIAlertAction(title: "Pripojiť", style: .default) { [weak self] _ in
                guard let self = self else { return }
                self.setLudoBusy(true)
                self.ludoClient.player(connection) { [weak self] result in
                    guard let self = self else { return }
                    self.setLudoBusy(false)
                    switch result {
                    case .success(let player):
                        guard !player.submitted, player.expiresAt > Date().timeIntervalSince1970 * 1000 else {
                            self.ludoMessage("Treba nový QR kód", "Tento odkaz už vypršal alebo bol sken odoslaný.")
                            return
                        }
                        self.ludoConnection = connection
                        self.ludoPlayer = player
                        self.updateUI()
                        #if APPCLIP
                        self.ludoMessage("Pripojené: \(player.name)", "Vytvor sken cez Skenovať, ulož ho cez Save a potom stlač Odoslať sken.")
                        #else
                        self.ludoMessage("Pripojené: \(player.name)", "Vytvor a ulož sken. Potom zvoľ Hlavičky → Odoslať do Hlavičiek.")
                        #endif
                    case .failure(let error): self.ludoMessage("Pripojenie zlyhalo", error.localizedDescription)
                    }
                }
            })
            present(alert, animated: true)
        } catch { ludoMessage("Neplatný odkaz", error.localizedDescription) }
    }

    private func confirmLudoUpload() {
        guard let connection = ludoConnection, let player = ludoPlayer, let cloud = lastScene?.pointCloud else { return }
        guard player.expiresAt > Date().timeIntervalSince1970 * 1000 else {
            ludoMessage("Odkaz vypršal", "V konfigurátore vytvor nový QR kód a pripoj hráča znova.")
            return
        }
        let alert = UIAlertController(title: "Odoslať sken pre \(player.name)?", message: "Súhlasíš so spracovaním uloženého 3D skenu na vytvorenie figúrky a jeho odoslaním na \(connection.origin)? Skontroluj, že je to správny sken. Počas odosielania nechaj aplikáciu otvorenú.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Zrušiť", style: .cancel))
        alert.addAction(UIAlertAction(title: "Súhlasím a odoslať", style: .default) { [weak self] _ in
            guard let self = self else { return }
            do {
                let data = try self.ludoPLY(cloud)
                self.setLudoBusy(true)
                self.isModalInPresentation = true
                UIApplication.shared.isIdleTimerDisabled = true
                self.ludoClient.upload(data, to: connection) { [weak self] result in
                    UIApplication.shared.isIdleTimerDisabled = false
                    guard let self = self else { return }
                    self.setLudoBusy(false)
                    self.isModalInPresentation = false
                    switch result {
                    case .success(let count):
                        self.ludoConnection = nil
                        self.ludoPlayer = nil
                        self.updateUI()
                        self.ludoMessage("Sken prijatý", "Server uložil \(count) bodov pre \(player.name). Vráť sa ku konfigurátoru na počítači. Napasovanie na figúrku ešte nie je pripravené.")
                    case .failure(let error): self.ludoMessage("Odoslanie zlyhalo", "\(error.localizedDescription)\nSken zostal uložený v telefóne. Odoslanie môžeš zopakovať.")
                    }
                }
            } catch { self.ludoMessage("Sken sa nedá odoslať", error.localizedDescription) }
        })
        present(alert, animated: true)
    }

    private func setLudoBusy(_ busy: Bool) {
        ludoBusy = busy
        view.isUserInteractionEnabled = !busy
        #if APPCLIP
        ludoButton.setTitle(busy ? "Pracujem…" : "Odoslať sken", for: .normal)
        ludoButton.isEnabled = !busy && ludoConnection != nil && lastScene?.pointCloud != nil
        #else
        ludoButton.setTitle(busy ? "Pracujem…" : "Hlavičky", for: .normal)
        #endif
    }

    private func ludoMessage(_ title: String, _ message: String) {
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }

    private func ludoPLY(_ cloud: SCPointCloud) throws -> Data {
        guard (100...350_000).contains(cloud.pointCount) else {
            throw LudoScanError.message("Sken musí obsahovať 100 až 350 000 bodov. Skús kratší alebo podrobnejší sken.")
        }
        return try LudoPLY.encode(cloud.pointsData as Data, count: cloud.pointCount,
                                  stride: SCPointCloud.pointStride(),
                                  positionOffset: SCPointCloud.positionOffset(),
                                  normalOffset: SCPointCloud.normalOffset())
    }
    
    private func loadScene() {
        if
            FileManager.default.fileExists(atPath: sceneGltfURL.path),
            let gltfAttributes = try? FileManager.default.attributesOfItem(atPath: sceneGltfURL.path),
            let dateCreated = gltfAttributes[FileAttributeKey.creationDate] as? Date
        {
            lastScene = SCScene(gltfAtPath: sceneGltfURL.path)
            lastSceneDate = dateCreated
            lastSceneThumbnail = UIImage(contentsOfFile: sceneThumbnailURL.path)
        }
        
        updateUI()
    }
    
    private func saveScene(scene: SCScene, thumbnail: UIImage?) {
        scene.writeToGLTF(atPath: sceneGltfURL.path)
        
        if let thumbnail = thumbnail, let pngData = thumbnail.pngData() {
            try? pngData.write(to: sceneThumbnailURL)
        }
        
        lastScene = scene
        lastSceneThumbnail = thumbnail
        lastSceneDate = Date()
        
        updateUI()
    }
    
    private func deleteScene() {
        let fileManager = FileManager.default
        
        if fileManager.fileExists(atPath: sceneGltfURL.path) {
            try? fileManager.removeItem(at: sceneGltfURL)
        }
        
        if fileManager.fileExists(atPath: sceneThumbnailURL.path) {
            try? fileManager.removeItem(at: sceneThumbnailURL)
        }
        
        lastScene = nil
        lastSceneThumbnail = nil
        lastSceneDate = nil
        
        updateUI()
    }
    
    // MARK: - Helpers
        
    private func updateUI() {
        #if APPCLIP
        ludoButton.isEnabled = !ludoBusy && ludoConnection != nil && lastScene?.pointCloud != nil
        #endif
        if lastSceneThumbnail == nil {
            showScanButton.layer.borderWidth = 0
            showScanButton.setTitle("no scan yet", for: UIControl.State.normal)
        } else {
            showScanButton.layer.borderWidth = 1
            showScanButton.setTitle(nil, for: UIControl.State.normal)
        }
        
        showScanButton.setImage(lastSceneThumbnail, for: UIControl.State.normal)
    }
}

extension ViewController: ScanningViewControllerDelegate {
    func scanningViewControllerDidCancel(_ controller: ScanningViewController) {
        dismiss(animated: true)
    }
    
    func scanningViewController(_ controller: ScanningViewController, didScan pointCloud: SCPointCloud) {
        let vc = ScenePreviewViewController(pointCloud: pointCloud, meshTexturing: controller.meshTexturing, landmarks: nil)
        vc.leftButton.addTarget(self, action: #selector(dismissPreviewedScanTapped), for: UIControl.Event.touchUpInside)
        vc.rightButton.addTarget(self, action: #selector(savePreviewedSceneTapped), for: UIControl.Event.touchUpInside)
        vc.leftButton.setTitle("Rescan", for: UIControl.State.normal)
        vc.rightButton.setTitle("Save", for: UIControl.State.normal)
        vc.leftButton.backgroundColor = UIColor(named: "DestructiveAction")
        vc.rightButton.backgroundColor = UIColor(named: "SaveAction")
        scenePreviewVC = vc
        controller.present(vc, animated: false)
    }

}

private extension URL {
    static let documentsURL: URL = {
        guard let documentsDirectory = NSSearchPathForDirectoriesInDomains(.documentDirectory, .userDomainMask, false).first
            else { fatalError("Failed to find the documents directory") }
        
        // Annoyingly, this gives us the directory path with a ~ in it, so we have to expand it
        let tildeExpandedDocumentsDirectory = (documentsDirectory as NSString).expandingTildeInPath
        
        return URL(fileURLWithPath: tildeExpandedDocumentsDirectory)
    }()
}

