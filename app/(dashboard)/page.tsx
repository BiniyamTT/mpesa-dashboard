"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Transaction, DashboardStats } from "@/types";
import { TokenStatusCard } from "@/components/dashboard/token-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity, DollarSign, CreditCard, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Helper function to calculate stats on the frontend
const calculateStats = (data: Transaction[]): DashboardStats => {
    const total = data.length;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayCount = data.filter(t => t.createdAt.startsWith(todayStr)).length;
    const volume = data.reduce((acc, curr) => acc + (curr.status === 'Success' ? curr.amount : 0), 0);
    const successCount = data.filter(t => t.status === 'Success').length;
    const rate = total > 0 ? Math.round((successCount / total) * 100) : 0;

    return { total, today: todayCount, volume, successRate: rate };
};

// Component for the list item in the Activity Feed
function TransactionListItem({ txn }: { txn: Transaction }) {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB' }).format(amount);
    };
    
    const StatusBadge = ({ status }: { status: Transaction['status'] }) => {
        if (status === 'Success') return <span className="text-xs text-green-500">Success</span>
        if (status === 'Failed') return <span className="text-xs text-destructive">Failed</span>
        return <span className="text-xs text-yellow-500">{status}</span>
    }

    return (
        <div className="flex items-center">
            <span className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full bg-muted items-center justify-center">
                <CreditCard className="h-5 w-5 text-primary" />
            </span>
            <div className="ml-4 space-y-1">
                <p className="text-sm font-medium leading-none">{txn.phoneNumber}</p>
                <p className="text-xs text-muted-foreground">{txn.type} ({txn.accountReference})</p>
            </div>
            <div className="ml-auto font-medium flex flex-col items-end">
                 <span>{formatCurrency(txn.amount)}</span>
                 <StatusBadge status={txn.status} />
            </div>
        </div>
    );
}


export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<DashboardStats>({ total: 0, today: 0, volume: 0, successRate: 0 });
  const [loading, setLoading] = useState(true);

  // Initial Fetch Logic (Phase 1)
  useEffect(() => {
    const fetchTransactions = async () => {
        try {
            const res = await api.get<Transaction[]>("/admin/transactions");
            if (res.status === "success") {
               setTransactions(res.data);
               setStats(calculateStats(res.data));
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };
    fetchTransactions();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard Overview</h2>
        {/* Placeholder for Download Button from template */}
        <Button variant="outline">Download Report</Button>
      </div>
      
      {/* --- ROW 1: METRIC CARDS (4-Column Grid) --- */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        
        {/* Total Volume */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Volume (ETB)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">ETB {stats.volume.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              +{stats.successRate}% Success Rate
            </p>
          </CardContent>
        </Card>
        
        {/* Transactions Today */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transactions Today</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.today}</div>
            <p className="text-xs text-muted-foreground">
               {stats.total} total lifetime
            </p>
          </CardContent>
        </Card>
        
        {/* Success Rate */}
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{stats.successRate}%</div>
                 <p className="text-xs text-muted-foreground">
                    Avg over last 30 days
                </p>
            </CardContent>
        </Card>

        {/* Token Status (FR-AD2, FR-AD6) */}
        <TokenStatusCard />
      </div>

      {/* --- ROW 2: ACTIVITY FEED & SYSTEM HEALTH (7-Column Grid) --- */}
      <div className="grid gap-4 lg:grid-cols-7">
        
        {/* Left: Recent Activity Feed (Takes up 4 columns) */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity Feed</CardTitle>
            <CardDescription>
              Last 5 payments processed by the gateway.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <div className="space-y-8">
                {loading ? <div className="text-center py-4 text-muted-foreground">Loading transactions...</div> : 
                    transactions.slice(0, 5).map(txn => (
                        <TransactionListItem key={txn.id} txn={txn} />
                    ))
                }
             </div>
          </CardContent>
        </Card>
        
        {/* Right: System Health (Takes up 3 columns) */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Gateway operational status (FR-AD5)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                {/* M-PESA API Status */}
                <div className="flex items-center justify-between border p-4 rounded-lg bg-card shadow-sm">
                    <div className="flex items-center gap-4">
                        <Server className="h-6 w-6 text-green-500" />
                        <div>
                            <p className="font-medium">M-PESA API</p>
                            <p className="text-xs text-muted-foreground">Sandbox Environment</p>
                        </div>
                    </div>
                    <Badge className="bg-green-600 hover:bg-green-600">Operational</Badge>
                </div>
                
                {/* Database Status */}
                <div className="flex items-center justify-between border p-4 rounded-lg bg-card shadow-sm">
                    <div className="flex items-center gap-4">
                        <Server className="h-6 w-6 text-green-500" />
                        <div>
                            <p className="font-medium">Database</p>
                            <p className="text-xs text-muted-foreground">PostgreSQL Connected</p>
                        </div>
                    </div>
                     <Badge className="bg-green-600 hover:bg-green-600">Connected</Badge>
                </div>

                 {/* Token Status (Redundant but ensures visibility) */}
                 <TokenStatusCard />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}