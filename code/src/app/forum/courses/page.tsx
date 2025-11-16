"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Users, Star, BookOpen, ChevronRight } from "lucide-react"

interface Course {
  _id: string
  code: string
  name: string
  au: number
  year: number
  school: string
  memberCount: number
  rating: {
    difficulty: number
    workload: number
    overall: number
    totalRatings: number
  }
  prerequisites: string[]
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSchool, setSelectedSchool] = useState<string>("all")
  const [selectedYear, setSelectedYear] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Fetch courses from API
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/forum/courses')
        if (!response.ok) {
          throw new Error('Failed to fetch courses')
        }
        const result = await response.json()
        setCourses(result.courses || [])
      } catch (error) {
        console.error('Error fetching courses:', error)
        setCourses([])
      } finally {
        setLoading(false)
      }
    }

    fetchCourses()
  }, [])

  // Filter courses based on search and filters
  useEffect(() => {
    let filtered = courses

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(course =>
        course.code.toLowerCase().includes(query) ||
        course.name.toLowerCase().includes(query)
      )
    }

    // School filter
    if (selectedSchool !== "all") {
      filtered = filtered.filter(course => course.school === selectedSchool)
    }

    // Year filter
    if (selectedYear !== "all") {
      filtered = filtered.filter(course => course.year.toString() === selectedYear)
    }

    setFilteredCourses(filtered)
  }, [courses, searchQuery, selectedSchool, selectedYear])

  const schools = Array.from(new Set(courses.map(course => course.school)))
  const years = Array.from(new Set(courses.map(course => course.year.toString()))).sort()

  const handleCourseClick = (courseCode: string) => {
    router.push(`/forum/courses/${courseCode}`)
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
        <BookOpen className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Course Forums</h1>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search courses by code or name..."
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

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Years</option>
          {years.map(year => (
            <option key={year} value={year}>Year {year}</option>
          ))}
        </select>
      </div>

      {/* Results Summary */}
      <div className="text-sm text-muted-foreground">
        Showing {filteredCourses.length} of {courses.length} courses
      </div>

      {/* Course List */}
      <div className="space-y-4">
        {filteredCourses.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-2">No courses found</p>
            <p className="text-sm text-muted-foreground/60">Try adjusting your search criteria</p>
          </div>
        ) : (
          filteredCourses.map((course) => (
            <Card
              key={course._id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleCourseClick(course.code)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Course Code and Name */}
                    <div className="flex items-start gap-3 mb-2">
                      <h3 className="font-semibold text-lg text-primary">
                        {course.code}
                      </h3>
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground mb-1">
                          {course.name}
                        </h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{course.au} AUs</span>
                          <Badge variant="outline">Year {course.year}</Badge>
                          <Badge variant="secondary">{course.school}</Badge>
                        </div>
                      </div>
                    </div>

                    {/* Prerequisites */}
                    {course.prerequisites.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs text-muted-foreground mb-1">Prerequisites:</p>
                        <div className="flex flex-wrap gap-1">
                          {course.prerequisites.map((prereq) => (
                            <Badge key={prereq} variant="outline" className="text-xs">
                              {prereq}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Stats and Rating */}
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{course.memberCount} members</span>
                      </div>

                      {course.rating.totalRatings > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            {renderStars(course.rating.overall)}
                          </div>
                          <span className="text-muted-foreground">
                            {course.rating.overall.toFixed(1)} ({course.rating.totalRatings} reviews)
                          </span>
                        </div>
                      )}
                    </div>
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