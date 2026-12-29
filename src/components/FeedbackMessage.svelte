<script lang="ts">
  let {
    message,
    variant,
    appearance = 'banner',
    messageClass = ''
  }: {
    message: string;
    variant: 'error' | 'success';
    appearance?: 'banner' | 'inline';
    messageClass?: string;
  } = $props();

  const styles = {
    banner: {
      error: 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
      success: 'rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900'
    },
    inline: {
      error: 'mt-3 text-sm text-red-800',
      success: 'mt-3 text-sm text-teal-800'
    }
  };
</script>

<p
  class="{messageClass} {styles[appearance][variant]}"
  role={variant === 'error' ? 'alert' : 'status'}
>
  {message}
</p>
