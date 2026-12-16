// A denied update can succeed with zero matching rows. Require a returned row.
export async function saved(request: PromiseLike<{ error: unknown }>, rollback?: () => void) {
  try {
    const { error } = await request;
    if (!error) return true;
  } catch {
    // Handle network failures in the same way as rejected database writes.
  }
  rollback?.();
  alert("保存失败，请检查网络和数据权限后重试。");
  return false;
}
