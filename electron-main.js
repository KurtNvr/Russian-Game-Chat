const { app, BrowserWindow, Menu, ipcMain, shell, Notification, nativeTheme, systemPreferences } = require('electron');
const path = require('path');
const isDev = process.argv.includes('--dev');

let mainWindow;

function createWindow() {
  // Создаем окно браузера
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'electron-preload.js'),
      webSecurity: true
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    titleBarStyle: 'default',
    show: false,
    backgroundColor: '#1f2937' // Цвет фона как в приложении
  });

  // Отключаем автозаполнение
  mainWindow.webContents.session.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowedPermissions = ['notifications'];
    callback(allowedPermissions.includes(permission));
  });

  // Блокируем запросы автозаполнения
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    if (message.includes('Autofill')) {
      event.preventDefault();
    }
  });

  // Загружаем ваше Spring Boot приложение
  const appUrl = isDev
    ? 'http://localhost:3000' // Next.js dev server
    : `file://${path.join(__dirname, '../dist/index.html')}`; // Production build

  mainWindow.loadURL(appUrl);

  // Показываем окно когда контент загружен
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();

    // В режиме разработки открываем DevTools
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Обработка внешних ссылок (открывать в браузере)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Предотвращаем навигацию на внешние сайты
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);

    if (parsedUrl.origin !== 'http://localhost:3000' && parsedUrl.origin !== 'file://') {
      event.preventDefault();
      shell.openExternal(navigationUrl);
    }
  });

  // Создаем меню приложения
  createApplicationMenu();
}

function createApplicationMenu() {
  const template = [
    {
      label: 'Файл',
      submenu: [
        {
          label: 'Настройки',
          accelerator: 'Ctrl+,',
          click: () => {
            // Открыть настройки
            mainWindow.webContents.send('open-settings');
          }
        },
        { type: 'separator' },
        {
          label: 'Выход',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Вид',
      submenu: [
        { role: 'reload', label: 'Перезагрузить' },
        { role: 'forceReload', label: 'Принудительная перезагрузка' },
        { role: 'toggleDevTools', label: 'Инструменты разработчика' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Сбросить масштаб' },
        { role: 'zoomIn', label: 'Увеличить' },
        { role: 'zoomOut', label: 'Уменьшить' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Полноэкранный режим' }
      ]
    },
    {
      label: 'Окно',
      submenu: [
        { role: 'minimize', label: 'Свернуть' },
        { role: 'close', label: 'Закрыть' }
      ]
    },
    {
      label: 'Уведомления',
      submenu: [
        {
          label: 'Настройки уведомлений',
          click: () => {
            mainWindow.webContents.send('open-notification-settings');
          }
        }
      ]
    },
    {
      label: 'Помощь',
      submenu: [
        {
          label: 'О Russian Game Chat',
          click: () => {
            showAboutDialog();
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function showAboutDialog() {
  const { dialog } = require('electron');
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'О Russian Game Chat',
    message: 'Russian Game Chat',
    detail: 'Версия 1.0.0\nДесктоп клиент для Russian Game Chat'
  });
}

// События жизненного цикла приложения
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC обработчики для взаимодействия с Node.js

// Уведомления
ipcMain.handle('show-notification', (event, data) => {
  if (!Notification.isSupported()) {
    console.log('Уведомления не поддерживаются в этой системе');
    return false;
  }

  try {
    const notification = new Notification({
      title: data.title,
      body: data.body,
      icon: data.icon || path.join(__dirname, 'assets/icon.png'),
      silent: true, // Звуки управляются отдельно
      actions: data.actions || [],
      closeButtonText: 'Закрыть'
    });

    notification.show();

    // Обработка кликов по уведомлению
    notification.on('click', () => {
      event.sender.send('notification-clicked', { title: data.title, body: data.body });
      // Фокус на приложение при клике
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
    });

    // Обработка действий в уведомлении
    notification.on('action', (event, index) => {
      event.sender.send('notification-action', {
        title: data.title,
        body: data.body,
        actionIndex: index,
        actionText: data.actions?.[index]?.text
      });
    });

    return true;
  } catch (error) {
    console.error('Error showing notification:', error);
    return false;
  }
});

// Установка badge count (для macOS и Linux)
ipcMain.handle('set-badge-count', (event, count) => {
  if (app.setBadgeCount) {
    app.setBadgeCount(count);
  }

  // Для Windows можно использовать overlay icon
  if (process.platform === 'win32') {
    // Windows implementation for badge count
  }

  return true;
});

// Проверка разрешений на уведомления
ipcMain.handle('check-notification-permission', () => {
  if (process.platform === 'darwin') {
    return systemPreferences.getMediaAccessStatus('notifications');
  }
  // Для других платформ используем браузерные разрешения
  return Notification.permission;
});

// Запрос разрешений на уведомления
ipcMain.handle('request-notification-permission', async () => {
  if (process.platform === 'darwin') {
    const status = await systemPreferences.askForMediaAccess('notifications');
    return status ? 'granted' : 'denied';
  }
  // Для других платформ разрешения обычно запрашиваются через браузер
  return 'granted';
});

// Получение информации о системе
ipcMain.handle('get-system-info', () => {
  return {
    platform: process.platform,
    version: process.getSystemVersion(),
    supportsNotifications: Notification.isSupported(),
    supportsBadge: !!app.setBadgeCount,
    isDev: isDev
  };
});

// Управление окном
ipcMain.handle('minimize-window', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

ipcMain.handle('focus-window', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

// Существующие IPC обработчики
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('get-settings', () => {
  // Загрузка настроек из файла или базы данных
  return {};
});

ipcMain.handle('save-settings', (event, settings) => {
  // Сохранение настроек в файл или базу данных
  return true;
});

// Голосовые каналы (существующие обработчики)
ipcMain.handle('voice-channel-join', (event, data) => {
  // Логика подключения к голосовому каналу
  console.log('Joining voice channel:', data);
  return { success: true };
});

ipcMain.handle('voice-channel-leave', (event, data) => {
  // Логика отключения от голосового канала
  console.log('Leaving voice channel:', data);
  return { success: true };
});

// Обработка событий голосовых каналов
ipcMain.on('voice-channel-update', (event, data) => {
  // Рассылка обновлений голосовых каналов
  if (mainWindow) {
    mainWindow.webContents.send('voice-channel-update', data);
  }
});

// Обработка готовности приложения
app.whenReady().then(() => {
  console.log('🚀 Russian Game Chat Electron app started');

  // Инициализация дополнительных сервисов
  if (process.platform === 'darwin') {
    // macOS специфичные настройки
    app.dock.setIcon(path.join(__dirname, 'assets/icon.png'));
  }
});

// Обработка ошибок
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});