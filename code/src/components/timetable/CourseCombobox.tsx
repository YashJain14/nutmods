'use client';

import * as React from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface Course {
  code: string;
  name: string;
  school: string;
}

interface CourseComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

export default function CourseCombobox({
  value,
  onValueChange,
  placeholder = 'Select course...',
}: CourseComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [courses, setCourses] = React.useState<Course[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState('');

  // Fetch courses on mount
  React.useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async (searchTerm: string = '') => {
    setLoading(true);
    try {
      const res = await fetch(`/api/courses?search=${encodeURIComponent(searchTerm)}`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses || []);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (search.length >= 2 || search.length === 0) {
        fetchCourses(search);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const selectedCourse = courses.find((course) => course.code === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {selectedCourse ? (
            <span className="flex items-center gap-2 overflow-hidden">
              <span className="font-semibold shrink-0">{selectedCourse.code}</span>
              <span className="text-muted-foreground text-xs truncate">
                {selectedCourse.name}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by code or name..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {loading ? 'Loading courses...' : 'No course found.'}
            </CommandEmpty>
            <CommandGroup>
              {courses.map((course) => (
                <CommandItem
                  key={course.code}
                  value={course.code}
                  onSelect={(currentValue) => {
                    const upperValue = currentValue.toUpperCase();
                    onValueChange(upperValue === value ? '' : upperValue);
                    setOpen(false);
                    setSearch('');
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4 shrink-0',
                      value === course.code ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span className="font-semibold">{course.code}</span>
                    <span className="text-xs text-muted-foreground truncate">
                      {course.name}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
