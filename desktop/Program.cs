namespace DomControlWin;

static class Program
{
    private static readonly string LogPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "DomControl",
        "startup.log"
    );

    [STAThread]
    static void Main()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(LogPath)!);
        File.WriteAllText(LogPath, $"{DateTime.Now:O} start{Environment.NewLine}");
        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
            Log("Unhandled: " + e.ExceptionObject);
        Application.ThreadException += (_, e) => Log("Thread: " + e.Exception);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);

        try
        {
            ApplicationConfiguration.Initialize();
            Log("config ok");
            Application.Run(new MainForm());
        }
        catch (Exception ex)
        {
            Log("Fatal: " + ex);
            MessageBox.Show(ex.ToString(), "DomControl", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private static void Log(string message)
    {
        try
        {
            File.AppendAllText(LogPath, $"{DateTime.Now:O} {message}{Environment.NewLine}");
        }
        catch
        {
            // ignore
        }
    }
}
