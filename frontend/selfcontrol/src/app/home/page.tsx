import { Zen_Kaku_Gothic_New } from "next/font/google";
import HomeScreen from "./HomeScreen";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function HomePage() {
  return (
    <div className={zenKakuGothicNew.className}>
      <HomeScreen />
    </div>
  );
}
