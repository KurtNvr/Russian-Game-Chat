// app/test/page.tsx - ТЕСТОВАЯ СТРАНИЦА

export default function TestPage() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial' }}>
      <h1>✅ Next.js работает!</h1>
      <p>Если вы видите эту страницу, значит Next.js запустился успешно.</p>
      <div style={{ marginTop: '20px' }}>
        <a href="/app" style={{ color: 'blue', textDecoration: 'underline' }}>
          Перейти в приложение
        </a>
      </div>
    </div>
  )
}