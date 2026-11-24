import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
    title: {
        default: "Operations",
        template: "%s · MetaPeptides Operations",
    },
    robots: {
        index: false,
        follow: false,
    },
};

export default function AdminRouteGroupLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return children;
}
