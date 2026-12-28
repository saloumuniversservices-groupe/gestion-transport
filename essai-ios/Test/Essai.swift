import XCTest
final class Essai: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari"), bord = XCUIApplication(bundleIdentifier: "com.apple.springboard"), web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    func vue(_ n: String) { let d = XCUIScreen.main.screenshot().pngRepresentation; try? d.write(to: URL(fileURLWithPath: "/tmp/gtp-ios/\(n).png")); print("ETAPE \(n)") }
    func arbre(_ a: XCUIApplication, _ n: String) { try? a.debugDescription.write(toFile: "/tmp/gtp-ios/\(n).txt", atomically: true, encoding: .utf8) }
    func trouve(_ a: XCUIApplication, _ mots: [String], _ t: TimeInterval = 5) -> XCUIElement? {
        for m in mots { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier == %@", m, m)).firstMatch; if e.waitForExistence(timeout: t) { return e } }
        for m in mots { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", m)).firstMatch; if e.waitForExistence(timeout: 1) { return e } }
        return nil
    }
    @discardableResult func touche(_ a: XCUIApplication, _ mots: [String], _ t: TimeInterval = 5) -> Bool {
        guard let e = trouve(a, mots, t) else { print("PAS TROUVE \(mots)"); return false }
        if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
        print("TOUCHE \(mots[0])"); sleep(2); return true
    }
    /* une touche : la première qui se touche vraiment (une fenêtre peut en cacher une autre du même nom) ; son nom est lu avant, car elle disparaît souvent après */
    @discardableResult func bouton(_ a: XCUIApplication, _ mot: String, _ t: TimeInterval = 5, dernier: Bool = false) -> Bool {
        let q = a.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", mot))
        guard q.firstMatch.waitForExistence(timeout: t) else { print("PAS TROUVE bouton \(mot)"); return false }
        var n = 0
        while n < 6 {
            let nb = q.count; for k in 0..<min(nb, 5) { let i = dernier ? nb - 1 - k : k; let e = q.element(boundBy: i); if e.exists && e.isHittable { e.tap(); print("TOUCHE bouton \(mot) (\(i))"); sleep(2); return true } }
            a.swipeUp(velocity: .slow); sleep(1); n += 1
        }
        print("PAS TOUCHABLE bouton \(mot)"); return false
    }
    func vaBien(_ a: XCUIApplication, _ mot: String) -> Bool { return a.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", mot)).firstMatch.exists }
    /* l'astuce de Safari (« Afficher les signets… ») cache le bas de l'écran : on la ferme */
    func astuce(_ a: XCUIApplication) { let e = a.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] 'Afficher les signets'")).firstMatch; if e.exists { a.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.664)).tap(); print("DIT astuce fermée"); sleep(2) } }
    /* Les questions de l'iPhone (position) */
    func autorise() {
        for _ in 0..<3 { var vu = false
            for a in [bord, web, safari] { for m in ["Autoriser lorsque l’app est active", "Lorsque l’app est active", "Autoriser une fois", "Autoriser"] {
                let b = a.buttons.matching(NSPredicate(format: "label ==[c] %@", m)).firstMatch
                if b.exists { print("DIT question : \(a.alerts.firstMatch.exists ? a.alerts.firstMatch.label : "?")"); vue("q-\(Int(Date().timeIntervalSince1970) % 10000)"); b.tap(); print("TOUCHE \(m)"); sleep(2); vu = true; break } } ; if vu { break } }
            if !vu { sleep(1) } }
    }
    /* Mettre l'icône sur l'écran d'accueil, avec les étapes que nous disons au client */
    func installe(_ p: String) {
        safari.activate(); sleep(3); vue(p + "01-safari")
        let x = safari.buttons.matching(NSPredicate(format: "label ==[c] 'Fermer' OR label ==[c] 'Close'")); for i in 0..<min(x.count, 4) { let e = x.element(boundBy: i); if e.exists && e.isHittable { e.tap(); print("TOUCHE Fermer \(i)"); sleep(1); break } }
        /* certificat de l'essai pas encore accepté : on le dit et on passe quand même */
        if safari.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'pas privée'")).firstMatch.exists { print("DIT certificat pas accepté"); for m in ["Afficher les détails", "visiter ce site", "Visiter le site web", "Visiter le site"] { let e = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", m)).firstMatch; if e.waitForExistence(timeout: 4) { e.tap(); print("TOUCHE \(m)"); sleep(3) } } ; vue(p + "01b-certificat") }
        let plus = safari.buttons.matching(NSPredicate(format: "identifier CONTAINS[c] 'More' OR label ==[c] 'Plus' OR label CONTAINS[c] 'Autres' OR label CONTAINS[c] 'Menu de la page'")).firstMatch
        if plus.waitForExistence(timeout: 4) { plus.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); print("TOUCHE trois points"); sleep(2) } else { print("PAS TROUVE trois points") }
        vue(p + "02-plus"); arbre(safari, p + "plus")
        let aide = safari.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] 'Afficher les signets'")).firstMatch
        if aide.exists { safari.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.664)).tap(); sleep(1); if plus.exists { plus.tap(); sleep(2) }; vue(p + "02b") }
        let par = safari.buttons.matching(NSPredicate(format: "label ==[c] 'Partager' OR label ==[c] 'Partager…' OR identifier == 'ShareButton'")).firstMatch
        if par.waitForExistence(timeout: 4) { par.tap(); print("TOUCHE Partager"); sleep(3) } else { print("PAS TROUVE Partager") }
        vue(p + "03-partager"); arbre(safari, p + "partager")
        sleep(3)
        let ac = NSPredicate(format: "label ==[c] 'Sur l’écran d’accueil' OR label ==[c] \"Sur l'écran d'accueil\"")
        /* on fait glisser la fenêtre de partage vers le haut (ou « En voir plus »), et on attend qu'elle ne bouge plus */
        for i in 0..<4 {
            safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.72)).press(forDuration: 0.05, thenDragTo: safari.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2))); sleep(4); vue(p + "04-\(i)")
            let q = safari.staticTexts.matching(ac); print("DIT « Sur l'écran d'accueil » : \(q.count)")
            if q.count > 0 { let f = q.element(boundBy: 0).frame, e = safari.frame; print("DIT place \(f)"); if f.midY > 60 && f.midY < e.height - 30 { safari.coordinate(withNormalizedOffset: CGVector(dx: f.midX / e.width, dy: f.midY / e.height)).tap(); print("TOUCHE Sur l'écran d'accueil"); break } }
        }
        sleep(2); vue(p + "05-ajouter"); arbre(safari, p + "ajouter")
        let aj = safari.buttons.matching(NSPredicate(format: "label ==[c] 'Ajouter'")).firstMatch
        if aj.waitForExistence(timeout: 4) { aj.tap(); print("TOUCHE Ajouter") } else { print("PAS TROUVE Ajouter"); let bj = bord.buttons.matching(NSPredicate(format: "label ==[c] 'Ajouter'")).firstMatch; if bj.exists { bj.tap(); print("TOUCHE Ajouter (bureau)") } }
        sleep(3); vue(p + "06-bureau")
    }
    func ouvre(_ nom: String) -> XCUIApplication {
        XCUIDevice.shared.press(.home); sleep(2); let i = bord.icons[nom]; var n = 0
        while !i.isHittable && n < 3 { bord.swipeLeft(); sleep(1); n += 1 }
        if i.exists { i.tap() } else { print("PAS TROUVE icône \(nom)") }
        sleep(16); print("APP \(web.state.rawValue)"); return web.state == .runningForeground ? web : bord
    }
    func parcours(_ l: XCUIApplication, _ p: String, _ rouvre: () -> Void) {
        vue(p + "01-ouvert"); arbre(l, p + "ouvert")
        astuce(l); for _ in 0..<3 { if !vaBien(l, "Passer") { break }; bouton(l, "Passer", 2) }; vue(p + "02-accueil")
        for _ in 0..<3 { bouton(l, "Démarrer le trajet"); sleep(1); if vaBien(l, "Valider et démarrer") { break } }; vue(p + "03-controle"); arbre(l, p + "controle")
        for tour in 0..<4 {
            let r = l.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] 'Bon'")), nb = r.count; print("DIT réponses « Bon » : \(nb)")
            var y: [CGFloat] = [], fr: [CGRect] = []; for i in 0..<min(nb, 24) { let e = r.element(boundBy: i); if e.exists { fr.append(e.frame) } }
            let t = l.frame; for f in fr { if y.contains(where: { abs($0 - f.midY) < 20 }) || f.midY < 130 || f.midY > t.height - 110 { continue }; y.append(f.midY); l.coordinate(withNormalizedOffset: CGVector(dx: f.midX / t.width, dy: f.midY / t.height)).tap(); usleep(400000) }
            print("DIT touchés : \(y)"); vue(p + "04-repondu-\(tour)")
            l.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75)).press(forDuration: 0.05, thenDragTo: l.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45))); sleep(1)
        }
        _ = bouton(l, "Valider et démarrer"); vue(p + "05-question"); arbre(bord, p + "question"); autorise(); sleep(4); vue(p + "06-bonne-route"); autorise()
        _ = bouton(l, "Merci", 3); sleep(3); vue(p + "07-suivi"); arbre(l, p + "suivi"); sleep(40); vue(p + "08-suivi-40s")
        XCUIDevice.shared.press(.home); print("DIT autre application"); sleep(30); rouvre(); sleep(6); vue(p + "09-revenu")
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")); print("DIT écran éteint"); sleep(25)
        XCUIDevice.shared.press(.home); sleep(2); bord.swipeUp(); sleep(4); vue(p + "10-rallume"); if l.state != .runningForeground { rouvre(); sleep(5) }
        _ = bouton(l, "Dépense"); vue(p + "11-depense"); _ = bouton(l, "Péage"); vue(p + "12-peage")
        let c = l.webViews.textFields.firstMatch; if c.waitForExistence(timeout: 3) { c.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(2); l.typeText("3000"); sleep(1); vue(p + "13-clavier") }
        _ = bouton(l, "Prendre une photo"); sleep(2); vue(p + "14-photo"); arbre(l, p + "photo")
    }
    func testSafari() throws {
        continueAfterFailure = true; safari.activate(); sleep(3)
        for _ in 0..<2 { if safari.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'pas privée'")).firstMatch.exists { print("DIT certificat pas accepté"); for m in ["Afficher les détails", "visiter ce site", "Visiter le site web"] { let e = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", m)).firstMatch; if e.waitForExistence(timeout: 4) { e.tap(); print("TOUCHE \(m)"); sleep(3) } } } }
        parcours(safari, "s") { self.safari.activate() }
    }
    func testChauffeur() throws {
        continueAfterFailure = true; installe("a"); let l = ouvre("Transport Pro")
        parcours(l, "b") { XCUIDevice.shared.press(.home); sleep(1); self.bord.icons["Transport Pro"].tap() }
        l.terminate(); sleep(1); _ = ouvre("Transport Pro"); vue("b16-rouvert"); autorise()
        _ = bouton(l, "Carburant"); sleep(3); autorise(); vue("b17-bon")
        XCUIDevice.shared.orientation = .landscapeLeft; sleep(3); vue("b18-couche"); XCUIDevice.shared.orientation = .portrait; sleep(2)
    }
    func testPdg() throws {
        continueAfterFailure = true
        installe("c")
        let l = ouvre("PDG Essai"); vue("d01-ouvert"); arbre(l, "d-ouvert")
        l.swipeUp(); l.swipeUp(); l.swipeUp(); l.swipeUp(); sleep(1); vue("d02-bas"); l.swipeDown(velocity: .fast); l.swipeDown(velocity: .fast); l.swipeDown(velocity: .fast); l.swipeDown(velocity: .fast); sleep(1)
        _ = bouton(l, "Menu"); vue("d03-menu"); _ = bouton(l, "Factures"); sleep(1); vue("d04-factures"); arbre(l, "d-factures")
        touche(l, ["FAC-2026-0008"]); vue("d05-facture"); _ = bouton(l, "Voir"); sleep(4); vue("d06-voir"); arbre(l, "d-voir")
        _ = bouton(l, "Partager", 5, dernier: true); sleep(6); vue("d07-partage"); arbre(l, "d-partage")
        for m in ["Fermer", "header.closeButton"] { let e = l.buttons[m].firstMatch; if e.exists && e.isHittable { e.tap(); print("TOUCHE \(m)"); sleep(2); break } }
        vue("d08-apres"); _ = bouton(l, "Imprimer"); sleep(4); vue("d09-imprimer"); arbre(l, "d-imprimer"); arbre(bord, "d-imprimer-bord")
    }
}
