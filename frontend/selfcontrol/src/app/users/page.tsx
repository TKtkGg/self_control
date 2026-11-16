import { Zen_Kaku_Gothic_New } from "next/font/google";
import UsersScreen from "./UsersScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function UsersPage() {
  return (
    <div className={zenKakuGothicNew.className}>
      <UsersScreen />
    </div>
  );
}
