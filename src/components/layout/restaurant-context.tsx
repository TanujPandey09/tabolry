"use client";

import * as React from "react";

export interface ActiveRestaurantMeta {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone?: string;
  phone?: string | null;
  address?: string | null;
  isPublished: boolean;
}

const RestaurantContext = React.createContext<ActiveRestaurantMeta | null>(null);

export function RestaurantProvider({
  value,
  children,
}: {
  value: ActiveRestaurantMeta | null;
  children: React.ReactNode;
}) {
  return (
    <RestaurantContext.Provider value={value}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useActiveRestaurant(): ActiveRestaurantMeta | null {
  return React.useContext(RestaurantContext);
}
