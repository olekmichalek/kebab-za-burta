using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
using System.Threading;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Collections.Generic;
[assembly:AssemblyTitle("Kebab za burtą!")]
[assembly:AssemblyCompany("Golden Studio Games")]
[assembly:AssemblyProduct("Kebab za burtą!")]
[assembly:AssemblyVersion("1.2.0.0")]
namespace ZaBurta {
class GameButton : Button {
    bool hover;
    public Color Fill;
    public GameButton(Color fill){
        Fill=fill;
        FlatStyle=FlatStyle.Flat;FlatAppearance.BorderSize=0;UseVisualStyleBackColor=false;
        Cursor=Cursors.Hand;BackColor=Color.Transparent;
        Font=new Font("Arial Black",15,FontStyle.Bold,GraphicsUnit.Pixel);
        MouseEnter+=(s,e)=>{hover=true;Invalidate();};
        MouseLeave+=(s,e)=>{hover=false;Invalidate();};
        SetStyle(ControlStyles.UserPaint|ControlStyles.AllPaintingInWmPaint|ControlStyles.OptimizedDoubleBuffer,true);
    }
    protected override void OnPaint(PaintEventArgs e) {
        var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
        Desktop.Box(g,2,5,Width-5,Height-7,14,Desktop.Navy);
        Desktop.Box(g,2,1,Width-5,Height-8,14,hover&&Enabled?ControlPaint.Light(Fill,.25f):Enabled?Fill:ControlPaint.Light(Fill,.45f));
        using(var b=new SolidBrush(Enabled?Desktop.Navy:Color.FromArgb(110,120,130)))
        using(var fmt=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center})
            g.DrawString(Text,Font,b,new Rectangle(1,-2,Width-2,Height),fmt);
    }
}
class Desktop : Form {
    public static Color Navy=Color.FromArgb(16,40,63);
    static Color Cream=Color.FromArgb(255,246,216);
    public static void Box(Graphics g,int x,int y,int w,int h,int radius,Color color) {
        using(var path=new GraphicsPath()){
            int r=radius*2;
            path.AddArc(x,y,r,r,180,90);path.AddArc(x+w-r,y,r,r,270,90);
            path.AddArc(x+w-r,y+h-r,r,r,0,90);path.AddArc(x,y+h-r,r,r,90,90);path.CloseFigure();
            using(var b=new SolidBrush(color))g.FillPath(b,path);
            using(var p=new Pen(Navy,3))g.DrawPath(p,path);
        }
    }
    GameButton first=new GameButton(Color.FromArgb(50,237,175));
    GameButton second=new GameButton(Color.FromArgb(255,207,67));
    TextBox input=new TextBox();
    ComboBox addresses=new ComboBox();
    Label title=new Label(),info=new Label();
    System.Windows.Forms.Timer statusTimer=new System.Windows.Forms.Timer();
    string mode="home",local;
    string[] links=new string[0];
    int copyFlash;
    public Desktop(){
        AutoScaleMode=AutoScaleMode.None;ClientSize=new Size(1024,576);
        StartPosition=FormStartPosition.CenterScreen;MaximizeBox=false;FormBorderStyle=FormBorderStyle.FixedSingle;
        Text="Kebab za burtą!    •    Golden Studio Games    |    Multiplayer PC 1.2";DoubleBuffered=true;
        try { Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch {}
        using(Stream s=Assembly.GetExecutingAssembly().GetManifestResourceStream("port"))
        using(Image bg=Image.FromStream(s))BackgroundImage=new Bitmap(bg);
        BackgroundImageLayout=ImageLayout.Stretch;
        first.SetBounds(75,336,332,58);second.SetBounds(75,401,332,58);
        title.SetBounds(66,262,350,34);info.SetBounds(64,464,354,56);
        foreach(var el in new[]{title,info}){
            el.BackColor=Cream;el.ForeColor=Navy;el.TextAlign=ContentAlignment.MiddleCenter;
            el.Font=new Font(el==title?"Arial Black":"Segoe UI",el==title?21:14,FontStyle.Bold,GraphicsUnit.Pixel);
        }
        input.SetBounds(78,301,325,27);addresses.SetBounds(78,301,325,27);
        input.Font=addresses.Font=new Font("Segoe UI",14,FontStyle.Regular,GraphicsUnit.Pixel);
        addresses.DropDownStyle=ComboBoxStyle.DropDownList;input.MaxLength=120;
        first.BackColor=second.BackColor=Cream;
        first.Click+=(s,e)=>Primary();second.Click+=(s,e)=>Secondary();
        Controls.AddRange(new Control[]{title,first,second,input,addresses,info});AcceptButton=first;
        KeyPreview=true;
        KeyDown+=(s,e)=>{if(e.KeyCode==Keys.Escape && mode=="join" && first.Enabled)Page("home");};
        statusTimer.Interval=1000;
        statusTimer.Tick+=(s,e)=>RefreshLiveInfo();
        FormClosing+=(s,e)=>{
          if(mode=="live" && e.CloseReason==CloseReason.UserClosing) {
            bool cancel=MessageBox.Show(this,"Wyłączyć serwer i rozłączyć załogę?","Kebab za burtą!",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes;
            e.Cancel=cancel;
            if(!cancel) { statusTimer.Stop(); Server.Stop(); }
          }
        };
        Page("home");
    }
    protected override void OnPaint(PaintEventArgs e){
        base.OnPaint(e);e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;
        Box(e.Graphics,54,258,374,278,24,Navy);Box(e.Graphics,54,251,374,278,24,Cream);
    }
    void RefreshLiveInfo() {
        if(mode!="live") return;
        if(copyFlash>0) { copyFlash--; return; }
        int online,total,m; string ph;
        Server.GetStatus(out online,out total,out ph,out m);
        string phaseText=ph=="lobby"?"W pokoju":ph=="end"?"Podsumowanie":ph=="vote"?"Głosowanie":"Mecz w toku";
        string netText=OnlyLocal()?"Tryb lokalny (127.0.0.1 — ten PC)":"Zostaw okno otwarte • Wyślij link znajomym";
        info.Text="Gracze online: "+online+" / 4   •   "+phaseText+"\r\n"+netText;
    }
    void Page(string s) {
        mode=s;input.Visible=s=="join";addresses.Visible=s=="live";
        first.Enabled=second.Enabled=true;first.Top=s=="home"?313:336;second.Top=s=="home"?386:401;
        if(s=="home"){
            statusTimer.Stop();
            title.Text="MULTIPLAYER PC";first.Text="ZAŁÓŻ POKÓJ";second.Text="DOŁĄCZ Z LINKU";
            info.Text="2–4 graczy   •   klawiatura i mysz\r\nSieć lokalna (LAN) lub wspólna sieć VPN";
        }else if(s=="join"){
            statusTimer.Stop();
            title.Text="Wklej zaproszenie";first.Text="DOŁĄCZ DO GRY";second.Text="WRÓĆ";
            info.Text="Wklej cały link od kapitana.\r\nSprawdzimy połączenie przed wejściem.";
            input.Focus();
        }else{
            title.Text="SERWER DZIAŁA";first.Text="OTWÓRZ GRĘ";second.Text="KOPIUJ ZAPROSZENIE";
            copyFlash=0;
            RefreshLiveInfo();
            statusTimer.Start();
        }
    }
    bool OnlyLocal(){return links.Length==1 && links[0].StartsWith("http://127.");}
    internal static bool ValidLink(string link){
        if(String.IsNullOrEmpty(link)) return false;
        if(!Regex.IsMatch(link,@"\Ahttp://[0-9]{1,3}(\.[0-9]{1,3}){3}:[0-9]{4,5}/#[0-9a-f]{18}\z"))return false;
        IPAddress addr;Uri u;
        return Uri.TryCreate(link,UriKind.Absolute,out u) && u.Port>=8787 && u.Port<=8806 &&
           IPAddress.TryParse(u.Host,out addr) && Server.Private(addr) && link=="http://"+addr+":"+u.Port+"/"+u.Fragment;
    }
    internal static string ParseStatusResponse(string raw) {
        if(String.IsNullOrEmpty(raw)) return "Serwer nie zwrócił odpowiedzi.";
        int sep=raw.IndexOf("\r\n\r\n");
        if(sep<0 || !raw.StartsWith("HTTP/1.1 200")) return "Serwer zwrócił nieprawidłową odpowiedź.";
        try {
            string body=raw.Substring(sep+4);
            var data=Server.Json.Deserialize<Dictionary<string,object>>(body);
            if(data==null || !data.ContainsKey("ok") || !Convert.ToBoolean(data["ok"]))
                return "Pod tym adresem nie działa serwer Kebab za burtą!.";
            int players=data.ContainsKey("players")?Convert.ToInt32(data["players"]):0;
            int max=data.ContainsKey("max")?Convert.ToInt32(data["max"]):4;
            if(players>=max) return "Pokój jest pełny ("+players+"/"+max+").\r\nJeśli wracasz po rozłączeniu, odśwież starą kartę.";
            return null;
        } catch {
            return "Nieprawidłowa odpowiedź serwera gry.";
        }
    }
    internal static string ProbeServer(string link, int timeoutMs=2500) {
        if(!ValidLink(link)) return "Sprawdź, czy to pełny link dla graczy\r\nz przycisku „Kopiuj zaproszenie”.";
        try {
            var u=new Uri(link);
            using(var tcp=new TcpClient()) {
                var ar=tcp.BeginConnect(u.Host,u.Port,null,null);
                if(!ar.AsyncWaitHandle.WaitOne(timeoutMs,false))
                    return "Nie można połączyć z serwerem (limit czasu).\r\nSprawdź sieć LAN/VPN, zaporę i okno kapitana.";
                tcp.EndConnect(ar);
                tcp.ReceiveTimeout=timeoutMs; tcp.SendTimeout=timeoutMs;
                var ns=tcp.GetStream();
                byte[] req=Encoding.ASCII.GetBytes("GET /status HTTP/1.1\r\nHost: "+u.Host+":"+u.Port+"\r\nConnection: close\r\n\r\n");
                ns.Write(req,0,req.Length);
                var ms=new MemoryStream();
                byte[] buf=new byte[1024];
                int r;
                while((r=ns.Read(buf,0,buf.Length))>0 && ms.Length<16384) ms.Write(buf,0,r);
                return ParseStatusResponse(Encoding.UTF8.GetString(ms.ToArray()));
            }
        } catch {
            return "Nie można połączyć z serwerem.\r\nSprawdź sieć LAN/VPN, zaporę i okno kapitana.";
        }
    }
    void Primary(){
        if(mode=="live"){OpenGame(local);return;}
        if(mode=="join"){
            string link=input.Text.Trim();
            if(!ValidLink(link)){info.Text="Sprawdź, czy to pełny link dla graczy\r\nz przycisku „Kopiuj zaproszenie”.";return;}
            first.Enabled=second.Enabled=false;
            info.Text="Sprawdzam połączenie z serwerem…";
            var checker=new Thread(new ThreadStart(delegate(){
                string err=ProbeServer(link,2500);
                if(!IsDisposed) BeginInvoke(new Action(delegate(){
                    first.Enabled=second.Enabled=true;
                    if(err!=null){info.Text=err;return;}
                    info.Text="Połączono! Otwieram okno gry…";
                    OpenGame(link);
                }));
            }));
            checker.IsBackground=true;checker.Start();
            return;
        }
        title.Text="Uruchamiam serwer…";first.Enabled=second.Enabled=false;
        var worker=new Thread(new ThreadStart(delegate(){
            try {
                Server.Run(new string[0],(url,urls)=>BeginInvoke(new Action(delegate(){
                    local=url;links=urls;addresses.Items.Clear();
                    var items=Server.GetInviteItems();
                    if(items.Length==links.Length && items.Length>0) {
                        foreach(var it in items) addresses.Items.Add(it.label);
                    } else {
                        foreach(var u in links) addresses.Items.Add(new Uri(u).Authority);
                    }
                    addresses.SelectedIndex=0;Page("live");OpenGame(local);
                })));
            }catch(Exception e){
              if(!IsDisposed)BeginInvoke(new Action(delegate(){
                 MessageBox.Show(this,"Nie udało się uruchomić serwera.\r\n"+e.Message,Text);
                 Application.Exit();
              }));
            }
        }));
        worker.IsBackground=true;worker.Start();
    }
    void Secondary(){
        if(mode=="live"){
            string link=links[Math.Max(0,addresses.SelectedIndex)];
            try{
                Clipboard.SetText(link);
                copyFlash=4;
                info.Text=OnlyLocal()?"Skopiowano link lokalny (tylko ten PC).\r\nDo testu otwórz go w drugiej karcie.":"Skopiowano! Wyślij link ekipie\r\nw tej samej sieci LAN/VPN.";
            }
            catch{MessageBox.Show(this,link,"Zaproszenie");}
        }else Page(mode=="home"?"join":"home");
    }
    void OpenGame(string url) {
        string[] roots={Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles)};
        string[] browsers={@"Microsoft\Edge\Application\msedge.exe",@"Google\Chrome\Application\chrome.exe",@"BraveSoftware\Brave-Browser\Application\brave.exe"};
        try {
            var exe=(from file in browsers from dir in roots where !String.IsNullOrEmpty(dir) let path=Path.Combine(dir,file) where File.Exists(path) select path).FirstOrDefault();
            if(exe==null) Process.Start(new ProcessStartInfo(url){UseShellExecute=true});
            else Process.Start(new ProcessStartInfo(exe,"--app="+url+" --start-maximized"){UseShellExecute=true});
            WindowState=FormWindowState.Minimized;
        }catch{
            try{Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}catch{MessageBox.Show(this,"Otwórz ten adres na tym komputerze:\r\n"+url,Text);}
        }
    }
    [STAThread] public static void Main(){
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Desktop());
    }
}
}
