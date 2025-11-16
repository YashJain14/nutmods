"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Users, Star, GraduationCap, ChevronRight, Mail } from "lucide-react"

interface Professor {
  _id: string
  name: string
  email: string
  school: string
  courses: string[]
  memberCount: number
  rating: {
    teaching: number
    helpfulness: number
    overall: number
    totalRatings: number
  }
}

export default function ProfessorsPage() {
  const [professors, setProfessors] = useState<Professor[]>([])
  const [filteredProfessors, setFilteredProfessors] = useState<Professor[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSchool, setSelectedSchool] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Fetch professors from API
  useEffect(() => {
    const fetchProfessors = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/forum/professors')
        if (!response.ok) {
          throw new Error('Failed to fetch professors')
        }
        const result = await response.json()
        setProfessors(result.professors || [])
      } catch (error) {
        console.error('Error fetching professors:', error)
        setProfessors([])
      } finally {
        setLoading(false)
      }
    }

    fetchProfessors()
  }, [])

  // Filter professors based on search and filters
  useEffect(() => {
    let filtered = professors

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(professor =>
        professor.name.toLowerCase().includes(query) ||
        professor.courses.some(course => course.toLowerCase().includes(query)) ||
        professor.school.toLowerCase().includes(query)
      )
    }

    // School filter
    if (selectedSchool !== "all") {
      filtered = filtered.filter(professor => professor.school === selectedSchool)
    }

    setFilteredProfessors(filtered)
  }, [professors, searchQuery, selectedSchool])

  const schools = Array.from(new Set(professors.map(professor => professor.school)))

  const handleProfessorClick = (professorId: string) => {
    router.push(`/forum/professors/${professorId}`)
  }

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-3 w-3 ${
          i < Math.floor(rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
        }`}
      />
    ))
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 mb-6">
          <div className="animate-pulse bg-gray-200 h-10 flex-1 rounded"></div>
        </div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-32"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <GraduationCap className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Professor Forums</h1>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search professors by name, courses, or school..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <select
          value={selectedSchool}
          onChange={(e) => setSelectedSchool(e.target.value)}
          className="px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Schools</option>
          {schools.map(school => (
            <option key={school} value={school}>{school}</option>
          ))}
        </select>
      </div>

      {/* Results Summary */}
      <div className="text-sm text-muted-foreground">
        Showing {filteredProfessors.length} of {professors.length} professors
      </div>

      {/* Professor List */}
      <div className="space-y-4">
        {filteredProfessors.length === 0 ? (
          <div className="text-center py-12">
            <GraduationCap className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-2">No professors found</p>
            <p className="text-sm text-muted-foreground/60">Try adjusting your search criteria</p>
          </div>
        ) : (
          filteredProfessors.map((professor) => (
            <Card
              key={professor._id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleProfessorClick(professor._id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Professor Name and School */}
                    <div className="flex items-start gap-3 mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-primary mb-1">
                          {professor.name}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span>{professor.email}</span>
                          </div>
                          <Badge variant="secondary">{professor.school}</Badge>
                        </div>
                      </div>
                    </div>

                    {/* Courses Taught */}
                    <div className="mb-3">
                      <p className="text-xs text-muted-foreground mb-1">Courses:</p>
                      <div className="flex flex-wrap gap-1">
                        {professor.courses.slice(0, 6).map((course) => (
                          <Badge key={course} variant="outline" className="text-xs">
                            {course}
                          </Badge>
                        ))}
                        {professor.courses.length > 6 && (
                          <Badge variant="outline" className="text-xs text-muted-foreground">
                            +{professor.courses.length - 6} more
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Stats and Rating */}
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{professor.memberCount} followers</span>
                      </div>

                      {professor.rating.totalRatings > 0 && (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Overall:</span>
                            <div className="flex items-center gap-1">
                              {renderStars(professor.rating.overall)}
                            </div>
                            <span className="font-medium">
                              {professor.rating.overall.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Teaching:</span>
                            <div className="flex items-center gap-1">
                              {renderStars(professor.rating.teaching)}
                            </div>
                            <span className="font-medium">
                              {professor.rating.teaching.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">Helpfulness:</span>
                            <div className="flex items-center gap-1">
                              {renderStars(professor.rating.helpfulness)}
                            </div>
                            <span className="font-medium">
                              {professor.rating.helpfulness.toFixed(1)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    {professor.rating.totalRatings > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Based on {professor.rating.totalRatings} reviews
                      </p>
                    )}
                  </div>

                  {/* Arrow */}
                  <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-1" />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}