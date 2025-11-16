"use client"

import { useState } from "react"
import Link from "next/link"
import { Search, Menu, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Sidebar } from "@/components/layout/Sidebar"
import { ModeToggle } from "../theme-toggle"

export function Header() {
  const [searchQuery, setSearchQuery] = useState("")

  return (
    <header className="border-b bg-background sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left Side - Logo and Search */}
          <div className="flex items-center space-x-6">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <div className="grid grid-cols-2 gap-1">
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                  <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full"></div>
                </div>
              </div>
              <div className="font-bold text-xl">
                <span className="text-primary">Mod</span>
                <span className="text-destructive">Connect</span>
              </div>
            </Link>

            {/* Search Bar */}
            {/* <div className="w-96">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search here..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 w-full bg-muted border-none"
                />
              </div>
            </div> */}
          </div>

          {/* Right Side - Hamburger Menu */}
          <div>
            <ModeToggle />
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 p-0">
                <Sidebar />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}