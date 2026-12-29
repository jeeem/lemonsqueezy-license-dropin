<?php
/**
 * Drop-in license checks for a WordPress plugin.
 * Change LSD_LICENSE_BASE to the hosted tenant URL or a self-hosted host.
 */

if ( ! defined( 'LSD_LICENSE_BASE' ) ) {
	define( 'LSD_LICENSE_BASE', 'https://license-dropin.apps.grok.bot/t/TENANT_ID' );
}

function lsd_activate_license( $license_key, $instance_name ) {
	$response = wp_remote_post(
		LSD_LICENSE_BASE . '/v1/licenses/activate',
		array(
			'timeout' => 15,
			'headers' => array( 'Accept' => 'application/json' ),
			'body'    => array(
				'license_key'   => $license_key,
				'instance_name' => $instance_name,
			),
		)
	);

	if ( is_wp_error( $response ) ) {
		return array(
			'activated' => false,
			'error'     => $response->get_error_message(),
		);
	}

	$body = json_decode( wp_remote_retrieve_body( $response ), true );
	if ( ! empty( $body['activated'] ) && ! empty( $body['instance']['id'] ) ) {
		update_option( 'lsd_license_key', $license_key );
		update_option( 'lsd_instance_id', $body['instance']['id'] );
		update_option( 'lsd_license_valid', 1 );
	}
	return $body;
}

function lsd_validate_license() {
	$license_key = get_option( 'lsd_license_key' );
	$instance_id = get_option( 'lsd_instance_id' );
	if ( ! $license_key ) {
		return false;
	}

	$response = wp_remote_post(
		LSD_LICENSE_BASE . '/v1/licenses/validate',
		array(
			'timeout' => 15,
			'headers' => array( 'Accept' => 'application/json' ),
			'body'    => array(
				'license_key' => $license_key,
				'instance_id' => $instance_id,
			),
		)
	);

	if ( is_wp_error( $response ) ) {
		return (bool) get_option( 'lsd_license_valid' );
	}

	$body = json_decode( wp_remote_retrieve_body( $response ), true );
	$valid = ! empty( $body['valid'] );
	update_option( 'lsd_license_valid', $valid ? 1 : 0 );
	return $valid;
}

function lsd_schedule_license_check() {
	if ( ! wp_next_scheduled( 'lsd_daily_license_validate' ) ) {
		wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'lsd_daily_license_validate' );
	}
}
add_action( 'wp', 'lsd_schedule_license_check' );
add_action( 'lsd_daily_license_validate', 'lsd_validate_license' );
