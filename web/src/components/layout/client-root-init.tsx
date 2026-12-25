import type { ReactNode } from "react";
import { useEffect } from "react";

import { hydrateAssetLibrary } from "@/stores/use-asset-store";

export function ClientRootInit({ children }: { children: ReactNode }) {
    useEffect(() => {
        void hydrateAssetLibrary();
    }, []);
    return <>{children}</>;
}
