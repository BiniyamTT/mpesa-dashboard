"use client";

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { TokenStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from 'sonner'; // <--- UPDATED: Import toast directly from sonner

export function TokenStatusCard() {
  const [tokenData, setTokenData] = useState<TokenStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTokenStatus = async () => {
    try {
      const res = await api.get<TokenStatus>('/admin/token');
      if (res.status === 'success') {
          // Explicitly check for data presence
          if (res.data) setTokenData(res.data);
      }
    } catch (error) {
      console.error("Failed to fetch token status", error);
      // On fetch error (JSON.parse failure), explicitly set to null to trigger the error UI
      setTokenData(null); 
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      // Manual refresh endpoint (FR-AD6)
      await api.post('/admin/token/refresh', {});
      await fetchTokenStatus(); // Re-fetch after successful refresh
       toast.success("M-PESA Token Renewed", { // <--- UPDATED: Sonner call
            description: "The M-PESA token was successfully refreshed.",
        });
    } catch (error: any) {
      console.error("Failed to refresh token", error);
      toast.error("Refresh Failed", { // <--- UPDATED: Sonner call
          description: error.message || "Check network/backend logs.",
      });
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and polling logic (FR-AD2)
  useEffect(() => {
    fetchTokenStatus();
    // Poll every minute to update 'Active' status
    const interval = setInterval(fetchTokenStatus, 60000); 
    return () => clearInterval(interval);
  }, []);

  // --- RENDERING ERROR/INITIAL STATE ---
  if (!tokenData) return (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">OAuth Token Status</CardTitle>
        </CardHeader>
        <CardContent>
            <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <span className="text-muted-foreground text-sm">Error/Expired</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
                 Please ensure you are logged in or click Force Refresh.
            </p>
            <div className="mt-2">
                 <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={handleRefresh} 
                    disabled={loading}
                    className="w-full"
                >
                    {loading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : 'Force Refresh (FR-AD6)'}
                </Button>
            </div>
        </CardContent>
    </Card>
  );

  // --- RENDERING ACTIVE/EXPIRED STATE ---
  const isActive = tokenData.status === 'Active';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">OAuth Token Status</CardTitle>
        {isActive ? <CheckCircle className="h-4 w-4 text-green-500" /> : <AlertCircle className="h-4 w-4 text-destructive" />}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
            <div className="flex flex-col">
                <div className="text-2xl font-bold flex items-center gap-2">
                    {isActive ? "Active" : "Expired"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                    Expires: {new Date(tokenData.expiresAt).toLocaleTimeString()}
                </p>
            </div>
             <Button 
                size="sm" 
                variant="outline" 
                onClick={handleRefresh} 
                disabled={loading}
                className="h-8 w-8 p-0"
            >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="sr-only">Refresh token (FR-AD6)</span>
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}