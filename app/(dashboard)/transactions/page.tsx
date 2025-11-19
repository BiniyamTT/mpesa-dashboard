"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Transaction } from "@/types";
import { TransactionDetailModal } from "@/components/transactions/detail-modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Loader2, RefreshCw, Search, Calendar as CalendarIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Date Picker Components
import { format } from "date-fns"
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RefreshCw as RefreshIcon } from "lucide-react";
import { DateRange } from "react-day-picker"; // Import DateRange type (assumed available from react-day-picker dependency)

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering and Search State
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  // --- REFACTOR: Use single DateRange state ---
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastFetchTimestamp, setLastFetchTimestamp] = useState<string>('');
  
  const [filterKey, setFilterKey] = useState(0); 

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Success':
        return <Badge className="bg-green-600 hover:bg-green-700">Success</Badge>;
      case 'Failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'Pending':
        return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-black">Pending</Badge>;
      case 'Initiated':
        return <Badge variant="secondary">Initiated</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB' }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const handleFetch = async (isPolling: boolean = false) => {
    // If date range is set, disable polling
    if (dateRange?.from || dateRange?.to) isPolling = false; 

    // Only show full loading spinner for initial/filter fetch
    if (!isPolling) setLoading(true); 
    setError(null);
    try {
      let endpoint = '/admin/transactions';
      const params = new URLSearchParams();

      // 1. Smart Polling (Date Filter for real-time feed)
      if (isPolling && lastFetchTimestamp) {
        params.append('since', lastFetchTimestamp);
      }
      
      // 2. Explicit Date Range Filter
      if (!isPolling && dateRange?.from) { // Only apply range filter on manual fetch
          params.append('dateFrom', dateRange.from.toISOString().split('T')[0]); // YYYY-MM-DD
      }
      if (!isPolling && dateRange?.to) {
          params.append('dateTo', dateRange.to.toISOString().split('T')[0]);
      }
      
      // 3. Status Filter
      if (filterStatus) {
        params.append('status', filterStatus);
      }
      
      // 4. Search Filter (Phone Number / Reference)
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      
      if (params.toString()) {
        endpoint += '?' + params.toString();
      }

      const response = await api.get<Transaction[]>(endpoint);
      
      if (response.status === 'success') {
        const newTransactions = response.data;
        
        setTransactions(prev => {
            if (isPolling) {
                const existingIds = new Set(prev.map(t => t.id));
                const filteredNew = newTransactions.filter(t => !existingIds.has(t.id));
                return [...filteredNew, ...prev].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            } else {
                // Initial fetch or filter change: replace the whole list
                return newTransactions;
            }
        });
        
        if (!isPolling) {
            setLastFetchTimestamp(new Date().toISOString());
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch transactions:", err);
      setError(err.message || "Failed to load transaction data.");
    } finally {
      if (!isPolling) setLoading(false);
    }
  };

  // Effect 1: Initial Fetch OR Fetch on Filter/Search Change
  useEffect(() => {
    handleFetch(false);
  }, [filterKey]); 

  // Effect 2: Smart Polling Logic (runs every 5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
        // Disable polling if any filter is active
        if (!searchTerm && !filterStatus && !dateRange) {
            handleFetch(true); 
        }
    }, 5000); 

    return () => clearInterval(interval);
  }, [searchTerm, filterStatus, dateRange]); // Added date dependencies to stop polling
  
  // Handler to trigger a full fetch when search button is clicked
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterKey(prev => prev + 1); // Trigger useEffect
  };
  
  const handleFilterChange = (value: string) => {
    setFilterStatus(value === 'ALL' ? '' : value);
    setFilterKey(prev => prev + 1); 
  };
  
  // --- REFACTOR: Single handler for DateRange ---
  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);
    setFilterKey(prev => prev + 1);
  }
  
  const handleRefreshClick = () => {
    setSearchTerm('');
    setFilterStatus('');
    setDateRange(undefined); // Reset the date range
    setFilterKey(prev => prev + 1); 
  };

  const handleRowClick = (txn: Transaction) => {
    setSelectedTransaction(txn);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Transaction History</h2>
        <Button 
            variant="outline" 
            onClick={handleRefreshClick} 
            className="flex items-center gap-2"
        >
            <RefreshIcon className="h-4 w-4" />
            Clear Filters & Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All M-PESA Transactions</CardTitle>
          <CardDescription>
            Displaying {transactions.length} total records. Data updates every 5 seconds when no filters are applied.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* --- FILTER & SEARCH BAR --- */}
          <div className="flex items-center py-4 gap-4 flex-wrap">
            
            {/* Status Filter */}
            <Select onValueChange={handleFilterChange} value={filterStatus || 'ALL'}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="Success">Success</SelectItem>
                <SelectItem value="Failed">Failed</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Initiated">Initiated</SelectItem>
              </SelectContent>
            </Select>
            
            {/* --- REFACTOR: Use DateRangePicker --- */}
             <DateRangePicker 
                dateRange={dateRange} 
                setDateRange={handleDateRangeChange} 
                placeholder="Select Date Range"
             />
            
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center space-x-2 min-w-[200px]">
                <Input
                  placeholder="Search Phone or Reference..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
                <Button type="submit" size="icon" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
            </form>
          </div>
          {/* --- END FILTER & SEARCH BAR --- */}
          
          <div className="rounded-md border overflow-x-auto">
            {loading ? (
                <div className="text-center py-10 text-muted-foreground flex justify-center items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> {filterKey === 0 ? 'Loading initial data...' : 'Applying filter...'}
                </div>
            ) : error ? (
                <div className="text-center py-10 text-destructive">{error}</div>
            ) : transactions.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">No transactions found matching criteria.</div>
            ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Phone Number</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Receipt No.</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((txn) => (
                      <TableRow key={txn.id}>
                        <TableCell className="font-medium text-xs md:text-sm text-muted-foreground">
                          {formatDate(txn.createdAt)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(txn.status)}
                        </TableCell>
                        <TableCell>{txn.type}</TableCell>
                        <TableCell>{txn.phoneNumber}</TableCell>
                        <TableCell className="text-muted-foreground">{txn.accountReference || '-'}</TableCell>
                        <TableCell className="text-right font-bold">
                          {formatCurrency(txn.amount)}
                        </TableCell>
                         <TableCell className="text-xs font-mono">
                          {txn.mpesaTransactionID || txn.mpesaCheckoutRequestID || '-'}
                        </TableCell>
                        <TableCell>
                            <Button 
                                variant="secondary" 
                                size="sm" 
                                onClick={() => handleRowClick(txn)}
                                className="h-8 w-8 p-0"
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
            )}
          </div>
          {error && <div className="text-center py-4 text-destructive">{error}</div>}
        </CardContent>
      </Card>
      
      {/* Detail Modal (FR-AD4) */}
      <TransactionDetailModal 
        transaction={selectedTransaction}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />
    </div>
  );
}

// --- NEW DATE RANGE PICKER COMPONENT ---
interface DateRangePickerProps {
    dateRange: DateRange | undefined;
    setDateRange: (range: DateRange | undefined) => void;
    placeholder: string;
}

function DateRangePicker({ dateRange, setDateRange, placeholder }: DateRangePickerProps) {
    const dateText = dateRange?.from ? (
        dateRange.to ? (
          <>
            {format(dateRange.from, "LLL dd, y")} -{" "}
            {format(dateRange.to, "LLL dd, y")}
          </>
        ) : (
          format(dateRange.from, "LLL dd, y")
        )
      ) : (
        <span>{placeholder}</span>
      );

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    id="date"
                    variant={"outline"}
                    className={cn(
                        "w-[260px] justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground"
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateText}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    initialFocus
                    mode="range" // Key change: mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2} // Show two months side-by-side
                />
            </PopoverContent>
        </Popover>
    )
}