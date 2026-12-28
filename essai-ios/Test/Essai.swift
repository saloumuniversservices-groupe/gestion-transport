import XCTest
final class Essai: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"), bord = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    func vue(_ n: String) { let d = XCUIScreen.main.screenshot().pngRepresentation; try? d.write(to: URL(fileURLWithPath: "/tmp/gtp-ios/\(n).png")); print("ETAPE \(n)") }
    func arbre(_ a: XCUIApplication, _ n: String) { try? a.debugDescription.write(toFile: "/tmp/gtp-ios/\(n).txt", atomically: true, encoding: .utf8) }
    func trouve(_ a: XCUIApplication, _ mots: [String], _ t: TimeInterval = 5) -> XCUIElement? {
        for m in mots { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier == %@", m, m)).firstMatch; if e.waitForExistence(timeout: t) { return e } }
        for m in mots { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", m)).firstMatch; if e.waitForExistence(timeout: 1) { return e } }
        return nil
    }
    func touche(_ a: XCUIApplication, _ mots: [String], _ t: TimeInterval = 5) -> Bool {
        guard let e = trouve(a, mots, t) else { print("PAS TROUVE \(mots)"); return false }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        print("TOUCHE \(mots[0]) -> \(e.label)"); sleep(2); return true
    }
    func testTout() throws {
        continueAfterFailure = true
        safari.activate(); sleep(4); vue("01-safari"); arbre(safari, "safari")
        /* Les étapes que nous disons au client */
        if !touche(safari, ["Partager", "ShareButton", "Share"], 4) { _ = touche(safari, ["MoreMenuButton", "Plus", "Autres", "More"], 4); vue("02-plus"); arbre(safari, "plus"); _ = touche(safari, ["Partager", "Share"], 4) }
        vue("03-partager"); arbre(safari, "partager")
        if trouve(safari, ["Sur l’écran d’accueil", "Sur l'écran d'accueil", "Add to Home Screen"], 3)?.isHittable != true { safari.swipeUp(); sleep(1); vue("04-partager-bas"); arbre(safari, "partager-bas"); if trouve(safari, ["Sur l’écran d’accueil"], 2)?.isHittable != true { _ = touche(safari, ["Afficher plus", "Voir plus", "View More", "Plus"], 2); vue("04b") ; arbre(safari, "partager-plus") } }
        _ = touche(safari, ["Sur l’écran d’accueil", "Sur l'écran d'accueil", "Add to Home Screen"], 4); sleep(1); vue("05-ajouter"); arbre(safari, "ajouter")
        _ = touche(safari, ["Ajouter", "Add"], 4); sleep(3); vue("06-bureau"); arbre(bord, "bureau")
        /* Le logiciel ouvert depuis son icône */
        XCUIDevice.shared.press(.home); sleep(2)
        if !bord.icons["Transport Pro"].isHittable { bord.swipeLeft(); sleep(1) }
        bord.icons["Transport Pro"].tap(); sleep(9); vue("07-logiciel")
        let app = XCUIApplication(bundleIdentifier: "com.apple.webapp"); arbre(app, "logiciel"); print("APP \(app.state.rawValue)")
        let l: XCUIApplication = app.state == .runningForeground ? app : bord
        let ec = XCUIScreen.main.screenshot().image.size; print("ECRAN \(ec)")
        l.swipeUp(); sleep(1); l.swipeUp(); l.swipeUp(); l.swipeUp(); l.swipeUp(); sleep(1); vue("08-bas-de-page")
        l.swipeDown(); l.swipeDown(); l.swipeDown(); l.swipeDown(); l.swipeDown(); l.swipeDown(); sleep(1)
        _ = touche(l, ["Menu"], 4); vue("09-menu"); arbre(l, "menu")
        _ = touche(l, ["Factures"], 4); sleep(1); vue("10-factures"); arbre(l, "factures")
        _ = touche(l, ["FAC-2026-0008"], 4); vue("11-facture")
        l.swipeUp(); sleep(1); vue("12-facture-bas")
        _ = touche(l, ["Voir"], 4); sleep(3); vue("13-voir")
        _ = touche(l, ["Partager"], 4); sleep(3); vue("14-partage-iphone"); arbre(l, "partage-iphone")
        l.swipeDown(velocity: .fast); sleep(2); _ = touche(l, ["Fermer", "Close", "header.closeButton"], 2)
        vue("15-apres")
        _ = touche(l, ["Imprimer"], 3); sleep(3); vue("16-imprimer"); arbre(l, "imprimer")
        XCUIDevice.shared.press(.home); sleep(1)
        /* Écrire dans une fiche : le clavier, le zoom */
        l.terminate(); sleep(1); bord.icons["Transport Pro"].tap(); sleep(7)
        _ = touche(l, ["Nouveau voyage"], 4); sleep(1); vue("17-nouveau-voyage"); arbre(l, "nouveau-voyage")
        let c = l.textFields.firstMatch; if c.waitForExistence(timeout: 3) { c.tap(); sleep(2); c.typeText("Dakar"); sleep(1); vue("18-clavier") }
        XCUIDevice.shared.orientation = .landscapeLeft; sleep(3); vue("19-couche"); XCUIDevice.shared.orientation = .portrait; sleep(2)
    }
}
