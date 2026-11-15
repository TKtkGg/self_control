import AuthPageLayout from "@/components/layout/AuthPageLayout";
import SignUpForm from "./SignUpForm";

export default function SignUpPage() {
  return (
    <AuthPageLayout variant="signup" panelTitle="新規アカウント登録">
      <SignUpForm />
    </AuthPageLayout>
  );
}
