import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";
import { Outlet } from "react-router-dom";
import Header from "@/components/Header";
import LoadingScreen from "@/components/LoadingScreen";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

// Route components are code-split so the initial landing page only loads the
// JavaScript it needs. Secondary flows (payments, order tracking) and the
// entire authenticated admin area are fetched on demand.
const Index = lazy(() => import("@/pages/Index"));
const Login = lazy(() => import("@/pages/Login"));
const DynamicPage = lazy(() => import("@/pages/DynamicPage"));
const ApiManager = lazy(() => import("@/pages/ApiManager"));
const PaymentSuccess = lazy(() => import("@/pages/PaymentSuccess"));
const PaymentFailed = lazy(() => import("@/pages/PaymentFailed"));
const OrderTracking = lazy(() => import("@/pages/OrderTracking"));
const Sitemap = lazy(() => import("@/pages/Sitemap"));

const AdminLayout = lazy(() =>
  import("@/components/admin/AdminLayout").then((m) => ({ default: m.AdminLayout }))
);
const Dashboard = lazy(() =>
  import("@/components/admin/Dashboard").then((m) => ({ default: m.Dashboard }))
);
const Categories = lazy(() =>
  import("@/components/admin/Categories").then((m) => ({ default: m.Categories }))
);
const SingleCategory = lazy(() =>
  import("@/components/admin/SingleCategory").then((m) => ({ default: m.SingleCategory }))
);
const Pages = lazy(() =>
  import("@/components/admin/Pages").then((m) => ({ default: m.Pages }))
);
const Users = lazy(() =>
  import("@/components/admin/Users").then((m) => ({ default: m.Users }))
);
const ApiStatus = lazy(() =>
  import("@/components/admin/ApiStatus").then((m) => ({ default: m.ApiStatus }))
);
const Payments = lazy(() =>
  import("@/components/admin/Payments").then((m) => ({ default: m.Payments }))
);
const Domains = lazy(() =>
  import("@/components/admin/Domains").then((m) => ({ default: m.Domains }))
);

// Wrap a lazily-loaded element in its own Suspense boundary. Used for admin
// sub-routes so the surrounding sidebar stays mounted while content loads.
const withSuspense = (node: ReactNode): ReactNode => (
  <Suspense fallback={<LoadingScreen />}>{node}</Suspense>
);

const MainLayout = () => {
  return (
    <>
      <Header />
      <Suspense fallback={<LoadingScreen />}>
        <Outlet />
      </Suspense>
    </>
  );
};

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      {
        path: "/",
        element: <Index />,
      },
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/about",
        element: <DynamicPage />,
      },
      {
        path: "/features",
        element: <DynamicPage />,
      },
      {
        path: "/why-us",
        element: <DynamicPage />,
      },
      {
        path: "/reviews",
        element: <DynamicPage />,
      },
      {
        path: "/order-tracking",
        element: <OrderTracking />,
      },
      {
        path: "/order-tracking/:orderId",
        element: <OrderTracking />,
      },
      {
        path: "/payment/success",
        element: <PaymentSuccess />,
      },
      {
        path: "/payment/failed",
        element: <PaymentFailed />,
      },
      {
        path: "/sitemap.xml",
        element: <Sitemap />,
      },
      {
        path: "/:categorySlug/sitemap.xml",
        element: <Sitemap />,
      },
      {
        path: "/:categorySlug/:slug",
        element: <DynamicPage />,
      },
    ]
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute>
        {withSuspense(<AdminLayout />)}
      </ProtectedRoute>
    ),
    children: [
      {
        path: "",
        element: withSuspense(<Dashboard />),
      },
      {
        path: "categories",
        element: withSuspense(<Categories />),
      },
      {
        path: "categories/:slug",
        element: withSuspense(<SingleCategory />),
      },
      {
        path: "pages",
        element: withSuspense(<Pages />),
      },
      {
        path: "users",
        element: withSuspense(<Users />),
      },
      {
        path: "payments",
        element: withSuspense(<Payments />),
      },
      {
        path: "api-status",
        element: withSuspense(<ApiStatus />),
      },
      {
        path: "api-manager",
        element: withSuspense(<ApiManager />),
      },
      {
        path: "domains",
        element: withSuspense(<Domains />),
      },
    ],
  },
]);
