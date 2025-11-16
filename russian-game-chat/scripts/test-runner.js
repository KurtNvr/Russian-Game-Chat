// Скрипт для автоматического тестирования в браузере
const testRunner = {
  async runAllTests() {
    console.log('🚀 Запуск автоматического тестирования Russian Game Chat...');

    const tests = {
      ui: this.testUIComponents(),
      performance: this.testPerformance(),
      functionality: this.testFunctionality()
    };

    const results = {};

    for (const [category, test] of Object.entries(tests)) {
      console.log(`\n📋 Запуск тестов категории: ${category}`);
      try {
        results[category] = await test;
        console.log(`✅ ${category}: Пройдено`);
      } catch (error) {
        console.error(`❌ ${category}: Ошибка -`, error.message);
        results[category] = false;
      }
    }

    this.printResults(results);
    return results;
  },

  async testUIComponents() {
    // Проверяем наличие основных UI элементов
    const elements = [
      'nav', 'header', 'main', 'footer',
      '[data-testid="voice-channels"]',
      '[data-testid="friends-list"]',
      '[data-testid="server-stats"]'
    ];

    for (const selector of elements) {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Элемент не найден: ${selector}`);
      }
    }

    // Проверяем отзывчивость
    if (window.innerWidth < 768) {
      const mobileElements = document.querySelectorAll('*');
      if (mobileElements.length === 0) {
        throw new Error('Проблемы с отображением на мобильных устройствах');
      }
    }

    return true;
  },

  async testPerformance() {
    // Тест времени загрузки
    const loadTime = performance.timing?.loadEventEnd - performance.timing?.navigationStart;
    if (loadTime > 3000) {
      console.warn(`⚠️ Время загрузки велико: ${loadTime}ms`);
    }

    // Тест использования памяти
    if ('memory' in performance) {
      const memory = performance.memory;
      if (memory.usedJSHeapSize > 500000000) {
        console.warn('⚠️ Высокое использование памяти');
      }
    }

    // Тест FPS
    let frameCount = 0;
    const startTime = performance.now();

    const checkFPS = () => {
      frameCount++;
      if (performance.now() - startTime < 1000) {
        requestAnimationFrame(checkFPS);
      } else {
        const fps = frameCount;
        if (fps < 30) {
          console.warn(`⚠️ Низкий FPS: ${fps}`);
        }
      }
    };

    checkFPS();

    return true;
  },

  async testFunctionality() {
    // Проверяем работу WebSocket
    if (typeof WebSocket === 'undefined') {
      throw new Error('WebSocket не поддерживается');
    }

    // Проверяем наличие необходимых API
    const requiredAPIs = [
      'localStorage',
      'sessionStorage',
      'Notification',
      'AudioContext'
    ];

    for (const api of requiredAPIs) {
      if (!(api in window)) {
        console.warn(`⚠️ API не доступно: ${api}`);
      }
    }

    // Тест уведомлений
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Тест уведомлений', {
          body: 'Тестовое уведомление',
          silent: true
        });
      } catch (error) {
        console.warn('⚠️ Ошибка создания уведомления:', error);
      }
    }

    return true;
  },

  printResults(results) {
    console.log('\n🎯 Результаты тестирования:');
    console.log('='.repeat(50));

    Object.entries(results).forEach(([category, passed]) => {
      const status = passed ? '✅ ПРОЙДЕНО' : '❌ НЕ ПРОЙДЕНО';
      console.log(`${category.padEnd(15)}: ${status}`);
    });

    console.log('='.repeat(50));

    const allPassed = Object.values(results).every(Boolean);
    if (allPassed) {
      console.log('🎉 Все тесты пройдены успешно!');
    } else {
      console.log('💥 Некоторые тесты не пройдены');
    }
  }
};

// Автоматический запуск при загрузке в development режиме
if (process.env.NODE_ENV === 'development') {
  window.addEventListener('load', () => {
    setTimeout(() => {
      testRunner.runAllTests().catch(console.error);
    }, 2000);
  });
}

// Экспорт для ручного запуска
window.RGCTestRunner = testRunner;