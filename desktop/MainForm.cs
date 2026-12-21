using System.Diagnostics;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace DomControlWin;

public sealed class MainForm : Form
{
    private readonly WebView2 _webView = new();

    public MainForm()
    {
        Text = "DomControl — управление ЖК";
        Width = 1320;
        Height = 880;
        MinimumSize = new Size(900, 620);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(11, 11, 15);

        _webView.Dock = DockStyle.Fill;
        _webView.DefaultBackgroundColor = Color.FromArgb(11, 11, 15);
        Controls.Add(_webView);

        Load += async (_, _) => await InitializeAsync();
    }

    private async Task InitializeAsync()
    {
        try
        {
            var userData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "DomControl",
                "WebView2"
            );
            Directory.CreateDirectory(userData);

            var environment = await CoreWebView2Environment.CreateAsync(null, userData);
            await _webView.EnsureCoreWebView2Async(environment);

            var settings = _webView.CoreWebView2.Settings;
            settings.AreDefaultContextMenusEnabled = false;
            settings.IsStatusBarEnabled = false;
            settings.AreDevToolsEnabled = false;
            settings.IsZoomControlEnabled = true;

            var wwwroot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
            var indexPath = Path.Combine(wwwroot, "index.html");
            // Уникальная версия в URL + очистка кэша, чтобы после обновления
            // приложения WebView2 не показывал старую сборку интерфейса.
            var stamp = File.GetLastWriteTimeUtc(indexPath).Ticks;
            var indexUri = new Uri(indexPath).AbsoluteUri + $"?native=windows&v={stamp}";

            try
            {
                await _webView.CoreWebView2.Profile.ClearBrowsingDataAsync(
                    CoreWebView2BrowsingDataKinds.CacheStorage |
                    CoreWebView2BrowsingDataKinds.DiskCache);
            }
            catch
            {
                // очистка кэша не должна мешать запуску приложения
            }

            _webView.CoreWebView2.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                OpenExternal(e.Uri);
            };

            // Скачивание чека/файлов: сохраняем в «Загрузки» и открываем,
            // не создавая новых окон и вкладок внутри приложения.
            _webView.CoreWebView2.DownloadStarting += (_, e) =>
            {
                try
                {
                    var downloads = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
                        "Downloads"
                    );
                    Directory.CreateDirectory(downloads);
                    var fileName = Path.GetFileName(e.ResultFilePath);
                    if (string.IsNullOrWhiteSpace(fileName)) fileName = "Квитанция.html";
                    var target = Path.Combine(downloads, fileName);
                    e.ResultFilePath = target;
                    e.Handled = true;
                    e.DownloadOperation.StateChanged += (_, _) =>
                    {
                        if (e.DownloadOperation.State == CoreWebView2DownloadState.Completed)
                        {
                            try
                            {
                                Process.Start(new ProcessStartInfo(target) { UseShellExecute = true });
                            }
                            catch
                            {
                                // файл уже сохранён, даже если не удалось открыть
                            }
                        }
                    };
                }
                catch
                {
                    // при ошибке используем стандартное скачивание WebView2
                    e.Handled = false;
                }
            };

            _webView.CoreWebView2.NavigationStarting += (_, e) =>
            {
                if (!e.Uri.StartsWith("file:///", StringComparison.OrdinalIgnoreCase))
                {
                    e.Cancel = true;
                    OpenExternal(e.Uri);
                }
            };

            _webView.CoreWebView2.Navigate(indexUri);
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "Не удалось запустить DomControl.\n\n" +
                "Проверьте, что установлен компонент Microsoft Edge WebView2 Runtime.\n\n" +
                ex.Message,
                "DomControl",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error
            );
            Close();
        }
    }

    private static void OpenExternal(string uri)
    {
        if (!Uri.TryCreate(uri, UriKind.Absolute, out var parsed)) return;
        if (parsed.Scheme is not ("http" or "https" or "mailto" or "tel")) return;
        Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });
    }
}
