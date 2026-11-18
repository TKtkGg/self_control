import { Zen_Kaku_Gothic_New } from "next/font/google";
import ProfileScreen from "./ProfileScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function ProfilePage() {
  return (
    <div className={zenKakuGothicNew.className}>
      <ProfileScreen />
    </div>
  );
}
