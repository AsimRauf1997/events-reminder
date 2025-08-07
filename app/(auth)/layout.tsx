
export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
      <html>
        <body>
          <main>
            {/* Maybe a centered card layout */}
              {children}
          </main>
        </body>
      </html>
    )
  }
  