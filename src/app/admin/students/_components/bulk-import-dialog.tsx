'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useAdminStore } from '@/lib/store';
import { Upload, Loader2, CheckCircle2, AlertCircle, FileSpreadsheet, FileUp, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function BulkImportDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [csvData, setCsvData] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ success: number; errors: string[] }>({ success: 0, errors: [] });
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { bulkAddStudents } = useAdminStore();
  const { toast } = useToast();

  async function processImport(studentsToImport: any[]) {
    if (studentsToImport.length === 0) return;

    setIsImporting(true);
    setProgress(0);
    setStatus({ success: 0, errors: [] });

    const formattedData = studentsToImport.map(s => ({
      name: s.name,
      studentId: s.studentId.toString().toUpperCase(),
      department: s.department || 'General',
      email: `${s.studentId.toString().toLowerCase()}@student.cruiser.com`,
      password: 'spcet@1127',
      stopId: '',
    }));

    const results = await bulkAddStudents(formattedData, setProgress);
    
    setStatus(results);
    setIsImporting(false);
    
    toast({
      title: "Import Complete",
      description: `Processed ${studentsToImport.length} students.`,
    });
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Dynamically import XLSX to avoid bundle bloat and potential dev server hangs
    const XLSX = await import('xlsx');
    const reader = new FileReader();
    
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        
        // Assume first row is header, columns: Name, Student ID, Dept
        const students = data.slice(1)
          .filter(row => row[0] && row[1]) 
          .map(row => ({
            name: row[0],
            studentId: row[1],
            department: row[2]
          }));

        if (students.length === 0) {
          toast({ variant: "destructive", title: "Error", description: "No valid student data found in file." });
          return;
        }

        processImport(students);
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "Could not parse Excel file." });
      }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTextImport = () => {
    const rows = csvData.split('\n').filter(row => row.trim().length > 0);
    const students = rows.map(row => {
      const [name, rollNumber, department] = row.split(',').map(s => s?.trim());
      return { name, studentId: rollNumber, department };
    }).filter(s => s.name && s.studentId);

    if (students.length === 0) {
      toast({ variant: "destructive", title: "Error", description: "No valid data entered." });
      return;
    }

    processImport(students);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if(!open && !isImporting) {
            setCsvData('');
            setProgress(0);
            setStatus({ success: 0, errors: [] });
        }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" />
          Bulk Import
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Bulk Import Students</DialogTitle>
          <DialogDescription>
            Import multiple students at once using an Excel file or raw text.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {!isImporting && status.success === 0 && status.errors.length === 0 ? (
            <>
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Format Requirements</AlertTitle>
                <AlertDescription className="text-xs">
                  Your file must have 3 columns in this exact order:
                  <div className="mt-2 font-mono bg-muted p-2 rounded border">
                    Name | Student ID | Department
                  </div>
                  <p className="mt-1">Row 1 is skipped (header row).</p>
                </AlertDescription>
              </Alert>

              <Tabs defaultValue="file">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="file">Excel File</TabsTrigger>
                  <TabsTrigger value="text">Paste Text</TabsTrigger>
                </TabsList>
                
                <TabsContent value="file" className="mt-4">
                  <div 
                    className="border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept=".xlsx, .xls, .csv" 
                      onChange={handleFileUpload}
                    />
                    <FileSpreadsheet className="h-12 w-12 text-primary mb-4" />
                    <p className="font-medium">Click to upload Excel (.xlsx)</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Make sure Student ID is unique for every record.
                    </p>
                  </div>
                </TabsContent>
                
                <TabsContent value="text" className="mt-4">
                  <Textarea
                    placeholder="Alice Johnson, U2024001, CSE&#10;Bob Williams, U2024002, ECE"
                    className="min-h-[200px] font-mono text-sm"
                    value={csvData}
                    onChange={(e) => setCsvData(e.target.value)}
                  />
                  <Button className="w-full mt-4" onClick={handleTextImport} disabled={!csvData.trim()}>
                      <FileUp className="mr-2 h-4 w-4" />
                      Import from Text
                  </Button>
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between text-sm font-medium">
                <span>{isImporting ? 'Processing Students...' : 'Import Finished'}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20 text-center">
                    <p className="text-2xl font-bold text-primary">{status.success}</p>
                    <p className="text-xs text-muted-foreground uppercase">Imported</p>
                </div>
                <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20 text-center">
                    <p className="text-2xl font-bold text-destructive">{status.errors.length}</p>
                    <p className="text-xs text-muted-foreground uppercase">Failed</p>
                </div>
              </div>

              {status.errors.length > 0 && (
                <div className="max-h-[150px] overflow-y-auto p-2 border rounded bg-muted/30 text-xs space-y-1">
                    <p className="font-bold mb-1">Errors Details:</p>
                    {status.errors.map((err, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            {err}
                        </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {!isImporting && (status.success > 0 || status.errors.length > 0) ? (
            <Button onClick={() => setIsOpen(false)} className="w-full">Done</Button>
          ) : (
            <DialogClose asChild>
              <Button variant="ghost" disabled={isImporting}>Cancel</Button>
            </DialogClose>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
