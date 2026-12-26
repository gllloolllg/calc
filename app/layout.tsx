import "./globals.css"
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ja"><body>{children}</body></html>}
