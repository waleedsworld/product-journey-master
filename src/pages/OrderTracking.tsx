import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Truck, Package, Clock, Search, Copy, Check, CalendarClock, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

// Ordered pipeline of shipping states. The index of an order's current
// shipping_status inside this list drives the timeline, the overall progress
// bar and the estimated-delivery calculation below.
const SHIPPING_STAGES = ["processing", "shipped", "out_for_delivery", "delivered"] as const;

// Lead time (in days, from order creation) used to project an estimated
// delivery date. This is an intentionally simple client-side estimate so the
// storefront can surface a delivery expectation without extra backend fields.
const ESTIMATED_LEAD_DAYS = 5;

const OrderTracking = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [searchOrderId, setSearchOrderId] = useState("");
  const [copied, setCopied] = useState(false);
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

  // Copy the order reference to the clipboard so customers can quickly share it
  // with support. Falls back gracefully if the Clipboard API is unavailable.
  const handleCopyOrderId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast({ title: "Order ID copied", description: value });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: "destructive",
        title: "Couldn't copy",
        description: "Your browser blocked clipboard access.",
      });
    }
  };

  // Format an order amount using the order's own currency code, falling back to
  // a plain number if the currency is not recognised by Intl.
  const formatAmount = (amount: number, currencyCode: string) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: (currencyCode || "USD").toUpperCase(),
      }).format(amount);
    } catch {
      return `${amount} ${currencyCode?.toUpperCase() ?? ""}`.trim();
    }
  };

  // Project an estimated delivery date from the order creation date. Once an
  // order is delivered we surface that as a completed milestone instead.
  const getEstimatedDelivery = (createdAt: string, shippingStatus: string) => {
    const base = new Date(createdAt);
    if (Number.isNaN(base.getTime())) return null;
    const estimate = new Date(base);
    estimate.setDate(estimate.getDate() + ESTIMATED_LEAD_DAYS);
    const delivered = shippingStatus === "delivered";
    return {
      delivered,
      label: delivered ? "Delivered" : "Estimated delivery",
      date: estimate.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
    };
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

    // Translate the current shipping status into an overall completion
    // percentage for the summary progress bar. "Order Placed" always counts as
    // the first completed stage, so we measure progress across all stages + 1.
    const stageIndex = SHIPPING_STAGES.indexOf(order.shipping_status as typeof SHIPPING_STAGES[number]);
    const completedStages = stageIndex >= 0 ? stageIndex + 1 : 1;
    const totalStages = SHIPPING_STAGES.length + 1; // +1 for "Order Placed"
    const progressPercent = Math.min(100, Math.round((completedStages / totalStages) * 100));

    const estimated = getEstimatedDelivery(order.created_at, order.shipping_status);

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
      <div className="space-y-8">
        {/* Order summary card: surfaces the key order facts alongside a
            copy-to-clipboard reference and an overall progress indicator. */}
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">Order</span>
                <span className="font-mono text-sm font-semibold">{order.order_id}</span>
                <button
                  type="button"
                  onClick={() => handleCopyOrderId(order.order_id)}
                  className="text-gray-400 transition-colors hover:text-primary"
                  aria-label="Copy order ID"
                >
                  {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              {order.customer_name && (
                <p className="mt-1 text-sm text-gray-600">Placed by {order.customer_name}</p>
              )}
              <p className="mt-1 text-xs text-gray-400">
                Ordered on{' '}
                {new Date(order.created_at).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-primary">
                {formatAmount(order.amount, order.currency_code)}
              </p>
              <Badge variant={order.payment_status === 'paid' ? 'default' : 'secondary'} className="mt-1 capitalize">
                {order.payment_status}
              </Badge>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
              <span>Order progress</span>
              <span>{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>

          {estimated && (
            <div className="mt-4 flex items-center gap-2 rounded-md bg-accent/60 px-3 py-2 text-sm">
              <CalendarClock className="h-4 w-4 text-primary" />
              <span className="text-gray-600">{estimated.label}:</span>
              <span className="font-semibold text-primary">{estimated.date}</span>
            </div>
          )}
        </div>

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
      </div>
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
