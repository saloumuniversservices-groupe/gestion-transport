/* Gestion Transport Pro pour Windows (le propriétaire, 28/12/2026 : « sur ordinateur, ça doit marcher sans Chrome »).
   Une fenêtre à lui, avec son icône, qui montre le logiciel en ligne grâce à WebView2, le composant de Microsoft déjà dans Windows 10 et 11.
   Une nouveauté du logiciel se voit donc ici sans nouvelle version du programme. Aucun mot de passe ni secret n'est gardé par ce programme. */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Gestion Transport Pro")]
[assembly: AssemblyProduct("Gestion Transport Pro")]
[assembly: AssemblyCompany("Saloum Univers Services Groupe")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.6.2", FrameworkDisplayName = ".NET Framework 4.6.2")]

static class Programme
{
    public const string Nom = "Gestion Transport Pro", Version = "1.0";
    public static Uri Adresse = new Uri("https://transport.saloumuniversservices-groupe.com/");
    public static string Essai = null;          /* seulement pour nos essais, sur la même machine (localhost) */
    public static uint Reveil;

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string s);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int id);

    [STAThread]
    static void Main(string[] args)
    {
        foreach (var a in args)
        {
            Uri u;
            if (a.StartsWith("--essai=") && Uri.TryCreate(a.Substring(8), UriKind.Absolute, out u) && u.IsLoopback) { Adresse = u; Essai = Path.Combine(Path.GetTempPath(), "gtp-essai.log"); }
        }
        Reveil = RegisterWindowMessage("GestionTransportPro.Reveil");
        bool premier;
        using (var seul = new Mutex(true, "GestionTransportPro.Seul", out premier))
        {
            /* Déjà ouvert : on montre sa fenêtre au lieu d'en ouvrir une 2e */
            if (!premier) { AllowSetForegroundWindow(-1); PostMessage((IntPtr)0xffff, Reveil, IntPtr.Zero, IntPtr.Zero); return; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Fenetre());
        }
    }

    public static void Note(string t) { if (Essai != null) try { File.AppendAllText(Essai, DateTime.Now.ToString("HH:mm:ss ") + t + Environment.NewLine, Encoding.UTF8); } catch { } }
}

/* Les quelques phrases du programme, dans la langue de Windows */
static class Mots
{
    static readonly Dictionary<string, string[]> T = new Dictionary<string, string[]> {
        { "fr", new[] { "Ouverture…", "Pas de connexion Internet.", "Réessayer", "Il manque un petit composant gratuit de Microsoft (WebView2) sur cet ordinateur.\n\nTouchez OK pour le télécharger chez Microsoft, installez-le, puis ouvrez de nouveau Gestion Transport Pro.", "Le logiciel ne s'est pas ouvert : " } },
        { "en", new[] { "Opening…", "No Internet connection.", "Try again", "A small free component from Microsoft (WebView2) is missing on this computer.\n\nPress OK to download it from Microsoft, install it, then open Gestion Transport Pro again.", "The software did not open: " } },
        { "es", new[] { "Abriendo…", "Sin conexión a Internet.", "Reintentar", "Falta un pequeño componente gratuito de Microsoft (WebView2) en este ordenador.\n\nPulse Aceptar para descargarlo de Microsoft, instálelo y vuelva a abrir Gestion Transport Pro.", "El programa no se abrió: " } },
        { "pt", new[] { "A abrir…", "Sem ligação à Internet.", "Tentar de novo", "Falta um pequeno componente gratuito da Microsoft (WebView2) neste computador.\n\nClique em OK para o transferir da Microsoft, instale-o e abra de novo o Gestion Transport Pro.", "O programa não abriu: " } },
        { "ar", new[] { "جارٍ الفتح…", "لا يوجد اتصال بالإنترنت.", "إعادة المحاولة", "ينقص هذا الحاسوب مكوّن مجاني صغير من مايكروسوفت (WebView2).\n\nاضغط «موافق» لتنزيله من مايكروسوفت، ثم ثبّته وافتح Gestion Transport Pro من جديد.", "لم يفتح البرنامج: " } }
    };
    public static string De(int i) { string[] l; if (!T.TryGetValue(CultureInfo.CurrentUICulture.TwoLetterISOLanguageName, out l)) l = T["fr"]; return l[i]; }
}

class Fenetre : Form
{
    const string Cle = @"Software\Gestion Transport Pro";
    static readonly Color Bleu = Color.FromArgb(0x13, 0x21, 0x3F), Orange = Color.FromArgb(0xF5, 0x9E, 0x0B);
    readonly WebView2 web = new WebView2();
    readonly Panel accueil = new Panel();
    readonly Label texte = new Label();
    readonly Button encore = new Button();
    readonly System.Windows.Forms.Timer minute = new System.Windows.Forms.Timer { Interval = 10000 };
    FormBorderStyle bordAvant; FormWindowState etatAvant; bool plein;

    public Fenetre()
    {
        Text = Programme.Nom; BackColor = Bleu; KeyPreview = true;
        AutoScaleMode = AutoScaleMode.Dpi;
        var asm = Assembly.GetExecutingAssembly();
        try { using (var s = asm.GetManifestResourceStream("icone.ico")) Icon = new Icon(s); } catch { }
        MinimumSize = new Size(420, 480);
        Placer();

        /* L'écran d'attente : le logo, « Ouverture… », et « Réessayer » sans Internet */
        accueil.Dock = DockStyle.Fill; accueil.BackColor = Bleu;
        var logo = new PictureBox { SizeMode = PictureBoxSizeMode.Zoom, Size = new Size(112, 112) };
        try { using (var s = asm.GetManifestResourceStream("logo.png")) logo.Image = new Bitmap(s); } catch { }
        texte.ForeColor = Color.White; texte.Font = new Font("Segoe UI", 12.5f); texte.TextAlign = ContentAlignment.MiddleCenter; texte.Size = new Size(560, 60); texte.Text = Mots.De(0);
        encore.Text = Mots.De(2); encore.Font = new Font("Segoe UI Semibold", 11.5f); encore.BackColor = Orange; encore.ForeColor = Bleu; encore.FlatStyle = FlatStyle.Flat; encore.FlatAppearance.BorderSize = 0; encore.Size = new Size(190, 46); encore.Visible = false;
        encore.Click += (s, e) => Ouvrir();
        accueil.Controls.AddRange(new Control[] { logo, texte, encore });
        EventHandler centre = (s, e) =>
        {
            int m = accueil.Width / 2, h = accueil.Height / 2;
            logo.Location = new Point(m - logo.Width / 2, h - logo.Height - 20); texte.Location = new Point(m - texte.Width / 2, h); encore.Location = new Point(m - encore.Width / 2, h + texte.Height + 10);
        };
        accueil.Resize += centre;
        web.Dock = DockStyle.Fill; web.DefaultBackgroundColor = Bleu;
        Controls.Add(accueil); Controls.Add(web); accueil.BringToFront(); centre(null, null);
        minute.Tick += (s, e) => Ouvrir();
        Shown += async (s, e) => await Demarrer();
        FormClosing += (s, e) => Garder();
    }

    /* ---------- Démarrage ---------- */
    async Task Demarrer()
    {
        try
        {
            var dossier = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Programme.Nom, Programme.Essai == null ? "Donnees" : "Essai");
            Directory.CreateDirectory(dossier);
            var o = new CoreWebView2EnvironmentOptions { Language = CultureInfo.CurrentUICulture.Name };
            if (Programme.Essai != null) o.AdditionalBrowserArguments = "--remote-debugging-port=9333";
            var env = await CoreWebView2Environment.CreateAsync(null, dossier, o);
            await web.EnsureCoreWebView2Async(env);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show(this, Mots.De(3), Programme.Nom, MessageBoxButtons.OKCancel, MessageBoxIcon.Information) == DialogResult.OK) Dehors("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
            Close(); return;
        }
        catch (Exception e) { Programme.Note("ERREUR " + e); MessageBox.Show(this, Mots.De(4) + e.Message, Programme.Nom, MessageBoxButtons.OK, MessageBoxIcon.Warning); Close(); return; }

        var c = web.CoreWebView2; var r = c.Settings;
        r.AreDevToolsEnabled = Programme.Essai != null; r.IsStatusBarEnabled = false; r.AreHostObjectsAllowed = false;
        /* Le logiciel reconnaît ce programme à ce mot (js/appli.js) */
        r.UserAgent = r.UserAgent + " GestionTransportPro-Windows/" + Programme.Version;
        c.NavigationStarting += (s, e) =>
        {
            Uri u; if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out u)) return;
            if (u.Scheme == "about" || ChezNous(u)) return;
            e.Cancel = true; Dehors(e.Uri);
        };
        c.NavigationCompleted += (s, e) =>
        {
            if (e.WebErrorStatus == CoreWebView2WebErrorStatus.OperationCanceled) return;
            Programme.Note("PAGE " + e.IsSuccess + " " + e.WebErrorStatus);
            if (e.IsSuccess) { minute.Stop(); accueil.Visible = false; web.Focus(); }
            else { texte.Text = Mots.De(1); encore.Visible = true; accueil.Visible = true; accueil.BringToFront(); minute.Start(); }
        };
        /* WhatsApp, Wave, Google Maps, notre site… s'ouvrent dans le navigateur habituel de la personne */
        c.NewWindowRequested += (s, e) => { if (e.Uri.StartsWith("blob:")) return; e.Handled = true; Dehors(e.Uri); };
        c.ContainsFullScreenElementChanged += (s, e) => PleinEcran(c.ContainsFullScreenElement);
        c.ProcessFailed += (s, e) => { Programme.Note("PANNE " + e.ProcessFailedKind); if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive) BeginInvoke((Action)Ouvrir); };
        c.WebMessageReceived += Message;
        web.ZoomFactor = Zoom;
        web.ZoomFactorChanged += (s, e) => Zoom = web.ZoomFactor;
        Ouvrir();
    }

    static bool ChezNous(Uri u) { var a = Programme.Adresse; return u.Scheme == a.Scheme && string.Equals(u.Host, a.Host, StringComparison.OrdinalIgnoreCase) && u.Port == a.Port; }

    void Ouvrir()
    {
        if (web.CoreWebView2 == null) return;
        texte.Text = Mots.De(0); encore.Visible = false; minute.Stop();
        web.CoreWebView2.Navigate(Programme.Adresse.AbsoluteUri);
    }

    static void Dehors(string adresse)
    {
        Uri u; if (!Uri.TryCreate(adresse, UriKind.Absolute, out u)) return;
        if (Array.IndexOf(new[] { "http", "https", "mailto", "tel", "sms", "whatsapp" }, u.Scheme) < 0) return;
        Programme.Note("DEHORS " + adresse);
        if (Programme.Essai != null) return;
        try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { }
    }

    /* ---------- Un document à envoyer : il est mis dans Téléchargements et copié, prêt à coller (Ctrl + V) dans WhatsApp ou un e-mail ---------- */
    void Message(object s, CoreWebView2WebMessageReceivedEventArgs e)
    {
        Uri d; if (!Uri.TryCreate(e.Source, UriKind.Absolute, out d) || !ChezNous(d)) return;
        try
        {
            var m = new JavaScriptSerializer { MaxJsonLength = 60000000 }.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson);
            if (!"copier".Equals(m["t"])) return;
            string nom = Path.GetFileName((string)m["nom"]);
            foreach (var x in Path.GetInvalidFileNameChars()) nom = nom.Replace(x, '-');
            var ext = Path.GetExtension(nom).ToLowerInvariant();
            if (Array.IndexOf(new[] { ".pdf", ".jpg", ".jpeg", ".png", ".csv" }, ext) < 0) return;
            string lieu = Telechargements(), f = Path.Combine(lieu, nom); int n = 1;
            while (File.Exists(f)) f = Path.Combine(lieu, Path.GetFileNameWithoutExtension(nom) + " (" + n++ + ")" + ext);
            File.WriteAllBytes(f, Convert.FromBase64String((string)m["b64"]));
            var l = new System.Collections.Specialized.StringCollection { f };
            var o = new DataObject(); o.SetFileDropList(l);
            Clipboard.SetDataObject(o, true, 5, 100);
            Programme.Note("COPIE " + f + " " + new FileInfo(f).Length);
            web.CoreWebView2.PostWebMessageAsJson("{\"t\":\"copie\",\"ok\":true}");
        }
        catch (Exception x) { Programme.Note("ERREUR " + x); try { web.CoreWebView2.PostWebMessageAsJson("{\"t\":\"copie\",\"ok\":false}"); } catch { } }
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid id, uint f, IntPtr j, out IntPtr p);
    static string Telechargements()
    {
        try { IntPtr p; if (SHGetKnownFolderPath(new Guid("374DE290-123F-4565-9164-39C4925E467B"), 0, IntPtr.Zero, out p) == 0) { var s = Marshal.PtrToStringUni(p); Marshal.FreeCoTaskMem(p); if (Directory.Exists(s)) return s; } } catch { }
        return Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
    }

    /* ---------- La fenêtre : plein écran, taille et place gardées ---------- */
    void PleinEcran(bool oui)
    {
        if (oui == plein) return; plein = oui;
        if (oui) { bordAvant = FormBorderStyle; etatAvant = WindowState; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; }
        else { FormBorderStyle = bordAvant; WindowState = FormWindowState.Normal; WindowState = etatAvant; }
    }

    static double Zoom
    {
        get { try { using (var k = Registry.CurrentUser.OpenSubKey(Cle)) { int z = k == null ? 100 : (int)k.GetValue("zoom", 100); return z >= 50 && z <= 300 ? z / 100.0 : 1; } } catch { return 1; } }
        set { try { using (var k = Registry.CurrentUser.CreateSubKey(Cle)) k.SetValue("zoom", (int)Math.Round(value * 100)); } catch { } }
    }

    void Placer()
    {
        var a = Screen.PrimaryScreen.WorkingArea; StartPosition = FormStartPosition.Manual;
        bool grand = a.Width <= 1440;
        var b = new Rectangle(a.X + (a.Width - Math.Min(1366, a.Width * 9 / 10)) / 2, a.Y + a.Height / 20, Math.Min(1366, a.Width * 9 / 10), a.Height * 9 / 10);
        try
        {
            using (var k = Registry.CurrentUser.OpenSubKey(Cle)) if (k != null && k.GetValue("place") != null)
            {
                var p = Array.ConvertAll(((string)k.GetValue("place")).Split(','), int.Parse); var g = new Rectangle(p[0], p[1], p[2], p[3]);
                foreach (var ec in Screen.AllScreens) { var i = Rectangle.Intersect(ec.WorkingArea, g); if (i.Width > 200 && i.Height > 200) { b = g; grand = p[4] == 1; break; } }
            }
        }
        catch { }
        Bounds = b; if (grand) WindowState = FormWindowState.Maximized;
    }

    void Garder()
    {
        try
        {
            var b = WindowState == FormWindowState.Normal && !plein ? Bounds : RestoreBounds; bool grand = plein ? etatAvant == FormWindowState.Maximized : WindowState == FormWindowState.Maximized;
            using (var k = Registry.CurrentUser.CreateSubKey(Cle)) k.SetValue("place", b.X + "," + b.Y + "," + b.Width + "," + b.Height + "," + (grand ? 1 : 0));
        }
        catch { }
    }

    protected override void WndProc(ref System.Windows.Forms.Message m)
    {
        if (Programme.Reveil != 0 && m.Msg == Programme.Reveil) { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Maximized; Activate(); BringToFront(); return; }
        base.WndProc(ref m);
    }
}
