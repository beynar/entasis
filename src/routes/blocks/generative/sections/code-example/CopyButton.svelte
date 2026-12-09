<script lang="ts">
	import { Button } from 'entasis/button';
	import { checkIcon } from 'entasis/icons/check';
	import { copyIcon } from 'entasis/icons/copy';

	/** Copies a snippet; it reads "Copied" for two seconds, and says so to screen readers too. */
	interface Props {
		text: string;
		size?: 'small' | 'normal' | 'large';
	}

	let { text, size = 'small' }: Props = $props();
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			return;
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}
</script>

<Button
	tool={false}
	variant="ghost"
	color="neutral"
	{size}
	prefix={copied ? checkIcon : copyIcon}
	onclick={copy}
>
	{copied ? 'Copied' : 'Copy'}
</Button>
<span class="sr-only" role="status">{copied ? 'Copied to the clipboard' : ''}</span>
