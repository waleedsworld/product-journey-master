import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Truck, Package, Clock, Search, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const OrderTracking = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [searchOrderId, setSearchOrderId] = useState("");
  const { toast } = useToast();

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      if (!orderId) {
        throw new Error('Order ID is required');
      }
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Order not found');
      return data;
    },
    meta: {
      onError: (error: Error) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: error instanceof Error ? error.message : 'Failed to load order details',
        });
      },
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchOrderId.trim()) {
      navigate(`/order-tracking/${searchOrderId.trim()}`);
    }
  };

  const renderContent = () => {
    if (!orderId) {
      return (
        <div className="rounded-lg border border-dashed border-border bg-muted/30 py-12 px-6 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-medium">Track your order</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter your order ID above to see the latest delivery status.
          </p>
        </div>
      );
    }

    if (isLoading) {
      return (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground"
        >
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          <p>Loading order details…</p>
          <span className="sr-only">Loading order details</span>
        </div>
      );
    }

    if (error || !order) {
      return (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {error instanceof Error ? error.message : 'Failed to load order details'}
          </AlertDescription>
        </Alert>
      );
    }

    const steps = [
      {
        title: 'Order Placed',
        description: 'Your order has been confirmed',
        icon: CheckCircle,
        status: 'completed',
      },
      {
        title: 'Processing',
        description: 'Your order is being processed',
        icon: Package,
        status: order?.shipping_status === 'processing' ? 'current' : 
               order?.shipping_status === 'shipped' || order?.shipping_status === 'out_for_delivery' || order?.shipping_status === 'delivered' ? 'completed' : 'upcoming',
      },
      {
        title: 'Shipped',
        description: 'Your order has been shipped',
        icon: Truck,
        status: order?.shipping_status === 'shipped' ? 'current' :
               order?.shipping_status === 'out_for_delivery' || order?.shipping_status === 'delivered' ? 'completed' : 'upcoming',
      },
      {
        title: 'Out for Delivery',
        description: 'Your order is out for delivery',
        icon: Clock,
        status: order?.shipping_status === 'out_for_delivery' ? 'current' :
               order?.shipping_status === 'delivered' ? 'completed' : 'upcoming',
      },
    ];

    return (
      <ol className="space-y-8" aria-label="Order progress">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const statusLabel =
            step.status === 'completed'
              ? 'Completed'
              : step.status === 'current'
              ? 'In progress'
              : 'Upcoming';
          return (
            <li key={step.title} className="relative" aria-current={step.status === 'current' ? 'step' : undefined}>
              {index !== steps.length - 1 && (
                <div
                  className={`absolute left-6 top-14 w-0.5 h-12 ${
                    step.status === 'completed' ? 'bg-primary' : 'bg-border'
                  }`}
                  aria-hidden="true"
                />
              )}
              <div className="flex items-start gap-4">
                <div
                  className={`rounded-full p-3 ${
                    step.status === 'completed'
                      ? 'bg-primary text-primary-foreground'
                      : step.status === 'current'
                      ? 'bg-primary/20 text-primary'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold">
                    {step.title}
                    <span className="sr-only"> — {statusLabel}</span>
                  </h3>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <div className="min-h-screen bg-background pt-24 pb-12">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-8">
          <form onSubmit={handleSearch} className="flex gap-2" role="search">
            <label htmlFor="order-id-search" className="sr-only">
              Order ID
            </label>
            <Input
              id="order-id-search"
              type="text"
              placeholder="Enter Order ID"
              value={searchOrderId}
              onChange={(e) => setSearchOrderId(e.target.value)}
              className="flex-1"
            />
            <Button type="submit">
              <Search className="w-4 h-4 mr-2" aria-hidden="true" />
              Track Order
            </Button>
          </form>
        </div>
        <h1 className="text-2xl font-bold mb-8">Order Status</h1>
        {renderContent()}
      </div>
    </div>
  );
};

export default OrderTracking;