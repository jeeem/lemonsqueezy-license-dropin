# WordPress migration example

Premium WordPress plugins often activate keys with `wp_remote_post`. `license.php` posts the same body to the drop-in, stores the returned instance id in an option, and runs a daily validate through WP-Cron.

If validate times out or the request fails, the plugin keeps the last known valid state. An explicit invalid response still fails the license check.

Import existing keys with the CLI before changing the plugin URL. Sites that do not update the plugin keep calling Lemon Squeezy.
