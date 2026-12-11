import { Zen_Kaku_Gothic_New } from "next/font/google";
import UserDetailScreen from "./UserDetailScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

type UserPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function UserPage({ params }: UserPageProps) {
  const { userId } = await params;

  return (
    <div className={zenKakuGothicNew.className}>
      <UserDetailScreen userId={userId} />
    </div>
  );
}
