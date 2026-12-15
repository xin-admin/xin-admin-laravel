<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color to match Ant Design light/dark mode --}}
        <style>
            html {
                background-color: #ffffff;
            }

            html.dark {
                background-color: #141414;
            }
        </style>

        @php
            $siteTitle = $siteConfig['title'] ?? config('app.name', 'Laravel');
            $siteLogo = $siteConfig['logo'] ?? '';
            $siteDescribe = $siteConfig['describe'] ?? '';
        @endphp

        @if ($siteDescribe !== '')
            <meta name="description" content="{{ $siteDescribe }}">
        @endif

        @if ($siteLogo !== '')
            <link rel="icon" href="{{ $siteLogo }}">
            <link rel="apple-touch-icon" href="{{ $siteLogo }}">
        @else
            <link rel="icon" href="/favicon.ico" sizes="any">
            <link rel="icon" href="/favicon.svg" type="image/svg+xml">
            <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ $siteTitle }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
