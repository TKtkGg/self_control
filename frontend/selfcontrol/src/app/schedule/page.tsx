import { Zen_Kaku_Gothic_New } from "next/font/google";
import ScheduleScreen from "./ScheduleScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function SchedulePage() {
  return (
    <div className={zenKakuGothicNew.className}>
      <ScheduleScreen />
    </div>
  );
}
