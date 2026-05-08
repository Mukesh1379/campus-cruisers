
'use client';

import { useAdminStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { PlusCircle, Edit, Trash, Trash2, Loader2, Search, X, Filter, Download } from 'lucide-react';
import { StudentForm } from './_components/student-form';
import { BulkImportDialog } from './_components/bulk-import-dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Stop } from '@/lib/data';
import { useState, useMemo, useCallback } from 'react';

export default function StudentsPage() {
  const { students, routes, deleteStudent, bulkDeleteStudents } = useAdminStore();
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);

  // Helper to get stop and route info
  const getStopAndRouteInfo = useCallback((stopId: string) => {
    if (!stopId) return { stopName: 'Unassigned', routeName: 'N/A', stopTime: '' };
    for (const route of routes) {
      const stop = route.stops.find((s: Stop) => s.id === stopId);
      if (stop) {
        return { 
            stopName: String(stop.name || 'Unknown'), 
            routeName: String(route.name || 'Unknown'), 
            stopTime: String(stop.stopTime || '') 
        };
      }
    }
    return { stopName: 'Unassigned', routeName: 'N/A', stopTime: '' };
  }, [routes]);

  // Extract unique departments from students
  const departments = useMemo(() => {
    const depts = new Set<string>();
    students.forEach(s => {
      if (s.department) depts.add(String(s.department));
    });
    return Array.from(depts).sort();
  }, [students]);

  // Deduplication, Searching and Filtering logic
  const filteredStudents = useMemo(() => {
    const seenRollNumbers = new Set();
    const query = searchQuery.toLowerCase().trim();

    return students.filter(student => {
      // 1. Deduplicate by Roll Number (case-insensitive)
      const rollNo = String(student.studentId || '').toUpperCase();
      if (!rollNo) return false; 
      if (seenRollNumbers.has(rollNo)) return false;
      seenRollNumbers.add(rollNo);

      // 2. Filter by search query
      const { stopName, routeName } = getStopAndRouteInfo(student.stopId);
      
      // Robust string handling to prevent crashes
      const nameStr = String(student.name || '').toLowerCase();
      const deptStr = String(student.department || '').toLowerCase();
      const rollStr = String(rollNo || '').toLowerCase();
      const stopStr = String(stopName || '').toLowerCase();
      const routeStr = String(routeName || '').toLowerCase();

      const matchesSearch = !query || (
        nameStr.includes(query) ||
        rollStr.includes(query) ||
        deptStr.includes(query) ||
        stopStr.includes(query) ||
        routeStr.includes(query)
      );

      // 3. Filter by department
      const matchesDept = selectedDepts.length === 0 || selectedDepts.includes(String(student.department || ''));

      return matchesSearch && matchesDept;
    });
  }, [students, searchQuery, selectedDepts, getStopAndRouteInfo]);

  const handleDelete = async (studentId: string) => {
    await deleteStudent(studentId);
    toast({ title: "Student Deleted", description: "The student has been removed."});
  }

  const handleBulkDelete = async () => {
    setIsDeleting(true);
    try {
      await bulkDeleteStudents(selectedIds);
      toast({ title: "Bulk Deletion Successful", description: `Removed ${selectedIds.length} students.` });
      setSelectedIds([]);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Could not complete bulk deletion." });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      const XLSX = await import('xlsx');
      
      const exportData = filteredStudents.map(student => {
        const { stopName, routeName, stopTime } = getStopAndRouteInfo(student.stopId);
        return {
          'Route': routeName,
          'Assigned Stop': stopName,
          'Stop Timing': stopTime || 'N/A',
          'Name': student.name || 'N/A',
          'Roll Number': String(student.studentId || '').toUpperCase(),
          'Department': student.department || 'N/A',
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');
      
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `campus_cruiser_students_${timestamp}.xlsx`;
      
      XLSX.writeFile(workbook, filename);
      
      toast({
        title: "Export Successful",
        description: `Exported ${filteredStudents.length} students.`,
      });
    } catch (error) {
      toast({ variant: "destructive", title: "Export Failed", description: "Could not generate Excel file." });
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map(s => s.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold font-headline">Manage Students</h1>
        <div className="flex flex-wrap gap-2">
            {selectedIds.length > 0 && (
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={isDeleting}>
                            {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                            Delete Selected ({selectedIds.length})
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Bulk Delete Students</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete {selectedIds.length} selected students?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleBulkDelete}>Delete All</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
            <Button variant="outline" onClick={handleExport} disabled={filteredStudents.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Export Excel
            </Button>
            <BulkImportDialog />
            <StudentForm>
                <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Student
                </Button>
            </StudentForm>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
              placeholder="Search by Name, Roll No, Route..." 
              className="pl-10 pr-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground">
                  <X className="h-4 w-4" />
              </button>
          )}
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filter
              {selectedDepts.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {selectedDepts.length === 1 ? selectedDepts[0] : `${selectedDepts.length} Selected`}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56" align="start">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium leading-none">Departments</h4>
                {selectedDepts.length > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-auto p-0 text-xs text-muted-foreground underline"
                    onClick={() => setSelectedDepts([])}
                  >
                    Clear All
                  </Button>
                )}
              </div>
              <div className="grid gap-2 max-h-64 overflow-y-auto">
                {departments.map((dept) => (
                  <div key={dept} className="flex items-center space-x-2">
                    <Checkbox 
                      id={`dept-${dept}`} 
                      checked={selectedDepts.includes(dept)}
                      onCheckedChange={(checked) => {
                        setSelectedDepts(prev => 
                          checked 
                            ? [...prev, dept] 
                            : prev.filter(d => d !== dept)
                        );
                      }}
                    />
                    <Label htmlFor={`dept-${dept}`} className="font-normal cursor-pointer flex-1">
                      {dept}
                    </Label>
                  </div>
                ))}
                {departments.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">No departments found.</p>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12 text-center">
                <Checkbox 
                    checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length} 
                    onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Roll Number</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Stop</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length > 0 ? filteredStudents.map((student) => {
              const { stopName, routeName, stopTime } = getStopAndRouteInfo(student.stopId);
              return (
              <TableRow key={student.id} className={selectedIds.includes(student.id) ? "bg-primary/5" : ""}>
                <TableCell className="text-center">
                    <Checkbox checked={selectedIds.includes(student.id)} onCheckedChange={() => toggleSelectOne(student.id)} />
                </TableCell>
                <TableCell className="font-medium">{student.name || 'N/A'}</TableCell>
                <TableCell className="uppercase font-mono text-xs">{student.studentId || 'N/A'}</TableCell>
                <TableCell>{student.department || 'N/A'}</TableCell>
                <TableCell>
                    {routeName !== 'N/A' ? <Badge variant="outline">{routeName}</Badge> : <span className="text-muted-foreground">N/A</span>}
                </TableCell>
                <TableCell>
                    <div className="flex flex-col">
                        <span className="text-sm font-medium">{stopName}</span>
                        {stopTime && <span className="text-[10px] text-primary font-bold">{stopTime}</span>}
                    </div>
                </TableCell>
                <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                        <StudentForm student={student}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Edit className="h-4 w-4" />
                            </Button>
                        </StudentForm>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                    <Trash className="h-4 w-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Delete Student?</AlertDialogTitle>
                                <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(student.id)}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </TableCell>
              </TableRow>
            )}) : (
                <TableRow>
                    <TableCell colSpan={7} className="text-center h-24 text-muted-foreground italic">
                        No students found.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
