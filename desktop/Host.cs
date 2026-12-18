using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Diagnostics;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

namespace EstateStudio {
    // A small, local WebView2 shell. Only the bundled page or one explicitly
    // provided loopback project is allowed to navigate in this window.
    internal sealed class Window : Form {
        readonly WebView2 view=new WebView2();
        readonly string page;
        readonly string source;
        readonly bool project;
        readonly bool verify;
        readonly double dpi;
        readonly string output;
        readonly string profile;
        bool captured;
        readonly Timer watchdog=new Timer();
        protected override bool ShowWithoutActivation { get {return verify;} }
        protected override CreateParams CreateParams {
            get {var p=base.CreateParams;if(verify)p.ExStyle|=0x08000000;return p;}
        }
        public Window(string[] args){
            string root=AppDomain.CurrentDomain.BaseDirectory;
            Text="Estate Studio";BackColor=Color.FromArgb(18,22,21);
            source=Path.Combine(root,"www","index.html");
            page="https://room.estate-studio.invalid/index.html";
            profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Estate Studio","Viewer");
            for(int i=0;i<args.Length;i++){
                if(args[i]=="--project"&&i+1<args.Length){
                    var url=new Uri(args[++i]);
                    if(url.Scheme!="http"||url.Host!="127.0.0.1"||!url.IsLoopback||url.UserInfo!=""||url.Port<1024)
                        throw new ArgumentException("The desktop app only opens a local project.");
                    page=url.AbsoluteUri;project=true;
                }else if(args[i]=="--check"&&i+1<args.Length){
                    output=Path.GetFullPath(args[++i]);verify=true;
                    Directory.CreateDirectory(output);
                    profile=Path.Combine(output,"profile");
                }else throw new ArgumentException("Unknown option");
            }
            if(!project&&!File.Exists(source))throw new FileNotFoundException("Build the bundled room first.");
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode=AutoScaleMode.None;
            Size screen=Screen.PrimaryScreen.WorkingArea.Size;
            using(var desktop=Graphics.FromHwnd(IntPtr.Zero))dpi=desktop.DpiX/96.0;
            MinimumSize=verify?new Size(330,440):new Size((int)(385*dpi),(int)(505*dpi));
            ClientSize=new Size(Math.Min((int)(1360*dpi),screen.Width-(int)(42*dpi)),Math.Min((int)(850*dpi),screen.Height-(int)(95*dpi)));
            StartPosition=FormStartPosition.CenterScreen;
            if(verify){
                StartPosition=FormStartPosition.Manual;
                ClientSize=new Size(1420,880);
                Location=new Point(SystemInformation.VirtualScreen.Left-2400,SystemInformation.VirtualScreen.Top-1600);
                ShowInTaskbar=false;
                Activated+=delegate{ Fail("Unexpected foreground activation"); };
            }
            view.DefaultBackgroundColor=BackColor;view.Dock=DockStyle.Fill;Controls.Add(view);
            Shown+=async delegate{try{await Start();}catch(Exception ex){Fail(ex.Message);}};
        }
        void Fail(string msg){
            if(IsDisposed)return;
            Environment.ExitCode=2;
            if(verify)File.WriteAllText(Path.Combine(output,"error.txt"),msg);
            else MessageBox.Show(this,msg,"Estate Studio",MessageBoxButtons.OK,MessageBoxIcon.Information);
            Close();
        }
        async Task Start(){
            if(verify){watchdog.Interval=120000;watchdog.Tick+=delegate{Fail("Timed out opening the tested build.");};watchdog.Start();}
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            await view.EnsureCoreWebView2Async(env);
            if(verify)view.ZoomFactor=1.0/dpi;
            var c=view.CoreWebView2;
            c.Settings.IsStatusBarEnabled=false;
            c.Settings.IsZoomControlEnabled=true;
            c.Settings.IsPasswordAutosaveEnabled=false;
            c.Settings.IsGeneralAutofillEnabled=false;
            if(!project)c.SetVirtualHostNameToFolderMapping("room.estate-studio.invalid",Path.GetDirectoryName(source),CoreWebView2HostResourceAccessKind.DenyCors);
            c.NavigationStarting+=(s,e)=>{if(e.Uri.Split('#')[0]!=page)e.Cancel=true;};
            c.NewWindowRequested+=(s,e)=>{e.Handled=true;};
            c.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
            c.ContainsFullScreenElementChanged+=delegate{
                if(verify)return;
                if(c.ContainsFullScreenElement){
                    restoreBounds=Bounds;prior=WindowState;WindowState=FormWindowState.Normal;
                    FormBorderStyle=FormBorderStyle.None;Bounds=Screen.FromControl(this).Bounds;
                }else{
                    FormBorderStyle=FormBorderStyle.Sizable;Bounds=restoreBounds;WindowState=prior;
                }
            };
            c.WebMessageReceived+=async (s,e)=>{
                if(e.Source.Split('#')[0]!=page)return;
                try{
                    string msg=e.TryGetWebMessageAsString();
                    if(verify){
                        if(msg.StartsWith("status:")){File.AppendAllText(Path.Combine(output,"result.txt"),msg.Substring(7)+Environment.NewLine);return;}
                        if(msg.StartsWith("fail:")){Fail(msg.Substring(5));return;}
                        if(msg=="complete"){File.WriteAllText(Path.Combine(output,"pass.txt"),"PASS");watchdog.Stop();Close();return;}
                        if(msg.StartsWith("density:")){
                            var density=Double.Parse(msg.Substring(8),System.Globalization.CultureInfo.InvariantCulture);
                            view.ZoomFactor=Math.Max(.35,Math.Min(1.6,view.ZoomFactor/density));
                            await Task.Delay(650);c.PostWebMessageAsString("resized");return;
                        }
                        if(msg.StartsWith("size:")){
                            var grid=msg.Substring(5).Split('x');
                            ClientSize=new Size(Math.Max(360,Math.Min(int.Parse(grid[0]),1920)),Math.Max(480,Math.Min(int.Parse(grid[1]),1200)));
                            await Task.Delay(470);c.PostWebMessageAsString("resized");return;
                        }
                        if(msg.StartsWith("capture:")){
                            var name=msg.Substring(8);
                            if(!System.Text.RegularExpressions.Regex.IsMatch(name,@"^[A-Za-z0-9_-]{1,60}$"))return;
                            await Task.Delay(250);
                            using(var dst=new FileStream(Path.Combine(output,name+".png"),FileMode.CreateNew,FileAccess.Write))
                                await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,dst);
                            captured=true;c.PostWebMessageAsString("captured");
                        }
                        return;
                    }
                    if(msg=="browser")Process.Start(new ProcessStartInfo(project?page:source){UseShellExecute=true});
                }catch(Exception ex){Fail(ex.Message);}
            };
            if(verify){
                // Only the bundled, opt-in local verification page sends test events.
                bool room=!project&&File.Exists(Path.Combine(Path.GetDirectoryName(source),"example.glb"));
                await c.AddScriptToExecuteOnDocumentCreatedAsync("window.estateAutomatedCheck=true;window.checkRoom="+(room?"true":"false")+";");
                c.NavigationCompleted+=async (s,e)=>{
                    if(!e.IsSuccess){Fail(e.WebErrorStatus.ToString());return;}
                    await Task.Delay(75000);
                    if(!IsDisposed&&!captured)Fail("The review page did not return a test result.");
                };
            }
            c.Navigate(page);
        }
        Rectangle restoreBounds;
        FormWindowState prior;
    }
    internal static class Program {
        [DllImport("user32.dll")]static extern bool SetProcessDpiAwarenessContext(IntPtr value);
        [STAThread]static int Main(string[] args){
            try{
                try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{}
                Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new Window(args));return Environment.ExitCode;
            }catch(Exception e){
                if(Array.IndexOf(args,"--check")<0)MessageBox.Show(e.Message,"Estate Studio");
                return 2;
            }
        }
    }
}
