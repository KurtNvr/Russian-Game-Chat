const { contextBridge, ipcRenderer } = require('electron');

// Предоставляем безопасные API для рендерера
contextBridge.exposeInMainWorld('electronAPI', {
  // Уведомления
  showNotification: (data) => ipcRenderer.invoke('show-notification', data),
  setBadgeCount: (count) => ipcRenderer.invoke('set-badge-count', count),
  checkNotificationPermission: () => ipcRenderer.invoke('check-notification-permission'),
  requestNotificationPermission: () => ipcRenderer.invoke('request-notification-permission'),
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),

  // События уведомлений
  onNotificationClicked: (callback) => ipcRenderer.on('notification-clicked', callback),
  onNotificationAction: (callback) => ipcRenderer.on('notification-action', callback),

  // Управление окном
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  focusWindow: () => ipcRenderer.invoke('focus-window'),

  // Системные функции
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  // Настройки
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  // Голосовые каналы (существующие функции)
  onVoiceChannelUpdate: (callback) => ipcRenderer.on('voice-channel-update', callback),
  sendVoiceChannelJoin: (data) => ipcRenderer.invoke('voice-channel-join', data),
  sendVoiceChannelLeave: (data) => ipcRenderer.invoke('voice-channel-leave', data)
});