<script setup lang="ts">
import { onLaunch } from "@dcloudio/uni-app";
import { initTheme } from "./store/theme";

onLaunch(() => {
  initTheme();
});
</script>

<style>
page {
  background-color: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
</style>