'use client'

// Удаляем проблемные импорты или заменяем на простые компоненты
export default function SettingsPage() {
  return (
    <div className="flex-1 p-6">
      <h1 className="text-3xl font-bold text-white mb-8">Настройки</h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1 bg-gray-800 rounded-lg p-4">
          <nav className="space-y-2">
            <button className="w-full text-left p-3 bg-blue-600 text-white rounded-lg">
              Внешний вид
            </button>
            <button className="w-full text-left p-3 text-gray-300 hover:bg-gray-700 rounded-lg">
              Уведомления
            </button>
            <button className="w-full text-left p-3 text-gray-300 hover:bg-gray-700 rounded-lg">
              Голос и видео
            </button>
            <button className="w-full text-left p-3 text-gray-300 hover:bg-gray-700 rounded-lg">
              Безопасность
            </button>
          </nav>
        </div>

        {/* Main content */}
        <div className="lg:col-span-3 bg-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-bold text-white mb-4">Настройки внешнего вида</h2>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-medium">Темная тема</div>
                <div className="text-gray-400 text-sm">Использовать темную тему оформления</div>
              </div>
              <div className="relative inline-flex h-7 w-14 items-center rounded-full bg-blue-500">
                <span className="inline-block h-5 w-5 transform rounded-full bg-white translate-x-8" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-medium">Компактный режим</div>
                <div className="text-gray-400 text-sm">Уменьшить отступы между элементами</div>
              </div>
              <div className="relative inline-flex h-7 w-14 items-center rounded-full bg-gray-600">
                <span className="inline-block h-5 w-5 transform rounded-full bg-white translate-x-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}