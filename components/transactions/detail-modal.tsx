"use client";

import * as React from "react"
import { Transaction } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area" 
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DetailModalProps {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransactionDetailModal({ transaction, open, onOpenChange }: DetailModalProps) {
  if (!transaction) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Success': return <Badge className="bg-green-600 hover:bg-green-700">Success</Badge>;
      case 'Failed': return <Badge variant="destructive">Failed</Badge>;
      case 'Pending': return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-black">Pending</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB' }).format(amount);
  };

  const copyToClipboard = (text: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text);
    } else {
      // Fallback for non-secure contexts (like Canvas)
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* ADDED: flex flex-col - locks the height. sm:max-w-[800px] max-h-[90vh] ensures the dialog itself fits the screen */}
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col"> 
        <DialogHeader>
          <DialogTitle className="text-xl">Transaction Details</DialogTitle>
          <DialogDescription>
            Debugging information for request ID: {transaction.id}
          </DialogDescription>
        </DialogHeader>

        {/* --- Main Details Section --- */}
        <div className="grid grid-cols-2 gap-4 pb-4">
            <div>
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                {getStatusBadge(transaction.status)}
            </div>
            <div>
                <p className="text-sm font-medium text-muted-foreground">Amount</p>
                <p className="font-bold">{formatCurrency(transaction.amount)}</p>
            </div>
            <div>
                <p className="text-sm font-medium text-muted-foreground">Phone Number</p>
                <p>{transaction.phoneNumber}</p>
            </div>
            <div>
                <p className="text-sm font-medium text-muted-foreground">M-PESA ID</p>
                <p className="font-mono text-xs">{transaction.mpesaTransactionID || transaction.mpesaCheckoutRequestID || 'N/A'}</p>
            </div>
        </div>

        <Separator />

        {/* --- Payload Inspection Section (Scrollable) --- */}
        {/* ADDED: A fixed height (h-[40vh] or h-[300px]) is usually required here to force the ScrollArea to recognize its boundaries. */}
        <h4 className="font-semibold text-lg mb-2">Request/Response Payloads (FR-AD4)</h4>
    {/* ScrollArea now knows its parent is constrained */}
        <ScrollArea className="h-100 w-full rounded-md border p-4 bg-muted/20"> 
            <PayloadView 
                title="Initial Request (Sent to M-PESA)" 
                payload={transaction.initialRequestPayload} 
                copyFn={copyToClipboard}
            />
            <PayloadView 
                title="M-PESA Callback (Result)" 
                payload={transaction.callbackPayload} 
                copyFn={copyToClipboard}
            />
            <PayloadView 
                title="Failure Reason" 
                payload={transaction.failureReason} 
                isFailure={true}
                copyFn={copyToClipboard}
            />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Helper component to display JSON payloads
function PayloadView({ title, payload, isFailure, copyFn }: { title: string, payload: any, isFailure?: boolean, copyFn: (text: string) => void }) {
// ... (rest of PayloadView component remains the same, ensuring it includes the Copy button logic)
    if (!payload && !isFailure) return null;
    const content = typeof payload === 'object' && payload !== null ? JSON.stringify(payload, null, 2) : String(payload);
    
    return (
        <div className="mb-4 relative group">
            <p className="text-sm font-medium mb-1">{title}</p>
            <Button
                variant="ghost"
                size="sm"
                className="absolute top-0 right-0 h-6 px-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => copyFn(content)}
                title="Copy to clipboard"
            >
                <Copy className="h-3 w-3 mr-1" />
                Copy
            </Button>
            <pre className="text-xs p-2 rounded bg-background border overflow-x-auto whitespace-pre-wrap break-words">
                {content || (isFailure ? 'None' : 'Not received yet')}
            </pre>
        </div>
    );
}