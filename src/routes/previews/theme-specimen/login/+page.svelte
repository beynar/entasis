<script lang="ts">
	// Lab page: the composition of Linear's login screen, built with Entasis, so the Linear preset can
	// be compared with the real page side by side. Not linked anywhere.
	import { Button } from 'entasis/button';
	import { Stack } from 'entasis/stack';
</script>

<div
	class="bg-surface-canvas text-neutral grid min-h-screen content-start justify-items-center pt-[200px]"
>
	<Stack gap="lg" align="center" class="w-[288px]">
		<svg viewBox="0 0 100 100" class="text-neutral size-10" aria-hidden="true">
			<circle cx="50" cy="50" r="50" fill="currentColor" />
		</svg>
		<h1 class="text-lg font-medium">Log in to Linear</h1>
		<Stack gap="xl" class="w-full">
			<Button size="large" class="w-full">Continue with Google</Button>
			<Button size="large" variant="outline" class="w-full">Continue with email</Button>
			<Button size="large" variant="outline" class="w-full">Continue with SAML SSO</Button>
			<Button size="large" variant="outline" class="w-full">Log in with passkey</Button>
		</Stack>
		<p class="text-neutral/70 text-sm">
			Don’t have an account? <a href="#signup" class="text-neutral">Sign up</a> or
			<a href="#more" class="text-neutral">learn more</a>
		</p>
	</Stack>
</div>
