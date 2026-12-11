import AuthPageLayout from "@/components/layout/AuthPageLayout";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <AuthPageLayout variant="login" panelTitle="ログイン">
      <LoginForm />
    </AuthPageLayout>
  );
}
