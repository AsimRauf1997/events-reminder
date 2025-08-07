"use client"
import { SessionGuard } from "@/components/auth/session-guard"
import { SessionProvider } from "next-auth/react"


export default function AuthProvider({
  children,
}:{
    children:React.ReactNode
}) {
  return (
    <SessionProvider>
        {/* <SessionGuard> */}
        {children}
        {/* </SessionGuard> */}
     
    </SessionProvider>
  )
}