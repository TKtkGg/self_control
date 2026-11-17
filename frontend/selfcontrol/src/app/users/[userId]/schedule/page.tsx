import { Zen_Kaku_Gothic_New } from "next/font/google";
import UserScheduleScreen from "./UserScheduleScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

type UserSchedulePageProps = {
  params: Promise<{ userId: string }>;
};

export default async function UserSchedulePage({ params }: UserSchedulePageProps) {
  const { userId } = await params;

  return (
    <div className={zenKakuGothicNew.className}>
      <UserScheduleScreen key={userId} userId={userId} />
    </div>
  );
}
