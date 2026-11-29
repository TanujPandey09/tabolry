import { AuthBrandLoader } from "@/components/ui/auth-loader";
export default function Loading() {
  return (
    <AuthBrandLoader
      title="Loading sign in"
      description="Preparing your secure Tablory portal..."
    />
  );
}
