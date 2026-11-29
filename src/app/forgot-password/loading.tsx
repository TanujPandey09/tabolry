import { AuthBrandLoader } from "@/components/ui/auth-loader";
export default function Loading() {
  return (
    <AuthBrandLoader
      title="Account recovery"
      description="Preparing password reset..."
    />
  );
}
