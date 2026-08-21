const styleElement = document.createElement('dom-module');
styleElement.setAttribute('theme-for', 'vaadin-grid');

styleElement.innerHTML = `<template>
	<style>
		:host {
			@apply(--paper-font-common-base);
			--app-primary-color: #1e3a8a;
			--app-accent-color: #3b82f6;
			--app-accent-hover: #2563eb;
			--app-warn-color: #f59e0b;
			--app-success-color: #10b981;
			--app-danger-color: #ef4444;
			--app-bg-page: #f3f6fc;
			--app-bg-card: rgba(255, 255, 255, 0.85);
			--app-bg-drawer: rgba(255, 255, 255, 0.92);
			--app-text-primary: #0f2744;
			--app-text-secondary: #475569;
			--app-text-muted: #94a3b8;
			--app-border-subtle: rgba(15, 39, 68, 0.08);
			--app-border-medium: rgba(15, 39, 68, 0.12);
			--app-shadow-sm: 0 1px 2px 0 rgba(15, 39, 68, 0.06),
											 0 1px 3px 0 rgba(15, 39, 68, 0.08);
			--app-shadow-md: 0 4px 6px -1px rgba(15, 39, 68, 0.08),
											 0 2px 4px -2px rgba(15, 39, 68, 0.06);
			--app-shadow-lg: 0 10px 15px -3px rgba(15, 39, 68, 0.10),
											 0 4px 6px -4px rgba(15, 39, 68, 0.08);
			--app-gradient-header: linear-gradient(135deg,
				#0b2040 0%,
				#133265 40%,
				#1e3a8a 70%,
				#2563eb 100%);
			--app-drawer-width: 288px;
			display: block;
			font-family: 'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont,
				system-ui, sans-serif;
			color: var(--app-text-primary);
			background: var(--app-bg-page);
			-webkit-font-smoothing: antialiased;
			-moz-osx-font-smoothing: grayscale;
		}

		@media (prefers-color-scheme: dark) {
			:host {
				--app-primary-color: #60a5fa;
				--app-accent-color: #3b82f6;
				--app-accent-hover: #60a5fa;
				--app-bg-page: #0b1220;
				--app-bg-card: rgba(19, 30, 50, 0.85);
				--app-bg-drawer: rgba(15, 23, 42, 0.94);
				--app-text-primary: #e2e8f0;
				--app-text-secondary: #94a3b8;
				--app-text-muted: #64748b;
				--app-border-subtle: rgba(148, 163, 184, 0.08);
				--app-border-medium: rgba(148, 163, 184, 0.14);
				--app-shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.30),
												 0 1px 3px 0 rgba(0, 0, 0, 0.25);
				--app-shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.40),
												 0 2px 4px -2px rgba(0, 0, 0, 0.30);
				--app-shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.50),
												 0 4px 6px -4px rgba(0, 0, 0, 0.35);
				--app-gradient-header: linear-gradient(135deg,
					#020617 0%,
					#0b2040 40%,
					#1e3a8a 75%,
					#1d4ed8 100%);
			}
		}

		app-header {
			position: fixed;
			top: 0;
			left: 0;
			width: 100%;
			text-align: left;
			background: var(--app-gradient-header);
			color: #fff;
			box-shadow: 0 2px 10px rgba(15, 39, 68, 0.35);
			z-index: 50;
		}

		app-header::after {
			content: "";
			position: absolute;
			inset: 0;
			background: radial-gradient(1200px 200px at 90% -40%,
				rgba(245, 158, 11, 0.22), transparent 60%),
				radial-gradient(900px 160px at -10% 0%,
				rgba(96, 165, 250, 0.25), transparent 60%);
			pointer-events: none;
		}

		paper-toolbar {
			color: #ffffff;
			background: transparent;
			position: relative;
			z-index: 1;
			min-height: 60px !important;
		}

		.toolbar-top {
			background: transparent;
		}

		[main-title] {
			font-size: 1.025rem;
			font-weight: 600;
			letter-spacing: 0.01em;
			padding-left: 4px;
		}

		iron-icon {
			padding-right: 10px;
		}

		app-header paper-icon-button {
			--paper-icon-button-ink-color: rgba(255, 255, 255, 0.7);
			border-radius: 10px;
		}
		app-header paper-icon-button:hover {
			background: rgba(255, 255, 255, 0.10);
		}

		app-drawer {
			--app-drawer-content-container: {
				padding-top: 8px;
				padding-bottom: 24px;
				background: var(--app-bg-drawer);
				backdrop-filter: saturate(160%) blur(16px);
				-webkit-backdrop-filter: saturate(160%) blur(16px);
				border-right: 1px solid var(--app-border-medium);
			};
			height: 100%;
			top: 60px;
			z-index: 40;
			box-shadow: var(--app-shadow-md);
		}

		.drawer-list {
			box-sizing: border-box;
			width: 100%;
			height: 100%;
			padding: 12px 10px 20px;
			background: transparent;
			position: relative;
		}

		.drawer-list::before {
			content: "SigScale OCS";
			display: block;
			padding: 12px 22px 14px;
			font-weight: 700;
			font-size: 0.9rem;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--app-text-muted);
			border-bottom: 1px solid var(--app-border-subtle);
			margin-bottom: 8px;
		}

		.drawer-list a {
			display: flex;
			align-items: center;
			gap: 4px;
			padding: 8px 14px;
			margin: 2px 4px;
			text-decoration: none;
			color: var(--app-text-secondary);
			line-height: 1.6;
			font-size: 0.93rem;
			font-weight: 500;
			border-radius: 10px;
			transition: background-color 140ms ease, color 140ms ease,
				transform 140ms ease, box-shadow 140ms ease;
		}

		.drawer-list a:hover {
			background: rgba(59, 130, 246, 0.10);
			color: var(--app-text-primary);
		}

		.drawer-list a iron-icon,
		.drawer-list a paper-icon-button {
			--iron-icon-width: 20px;
			--iron-icon-height: 20px;
			color: var(--app-text-muted);
			margin-right: 6px;
			padding: 0;
		}

		.drawer-list a:hover iron-icon,
		.drawer-list a:hover paper-icon-button {
			color: var(--app-accent-color);
		}

		.drawer-list a.iron-selected {
			background: linear-gradient(120deg,
				rgba(59, 130, 246, 0.16),
				rgba(245, 158, 11, 0.08));
			color: var(--app-primary-color);
			font-weight: 600;
			box-shadow: inset 0 0 0 1px rgba(59, 130, 246, 0.18);
		}

		.drawer-list a.iron-selected iron-icon,
		.drawer-list a.iron-selected paper-icon-button {
			color: var(--app-accent-color);
		}

		.drawer-list iron-collapse#catalog,
		.drawer-list iron-collapse#subscribers,
		.drawer-list iron-collapse#logs,
		.drawer-list iron-collapse#ipdr {
			padding-left: 28px;
		}
		.drawer-list iron-collapse#tariff {
			padding-left: 36px;
		}
		.drawer-list iron-collapse#catalog > a,
		.drawer-list iron-collapse#subscribers > a,
		.drawer-list iron-collapse#logs > a,
		.drawer-list iron-collapse#ipdr > a,
		.drawer-list iron-collapse#tariff > a {
			font-size: 0.88rem;
			padding: 6px 12px;
		}

		paper-tabs.details {
			--paper-tabs-selection-bar-color: var(--app-accent-color);
		}

		.helpdialog {
			position: fixed;
			min-width: 20em;
			right: -36px;
			top: 41px;
			overflow: auto;
			padding: 0;
			display: inline-grid;
		}
		.dialog {
			overflow: auto;
			max-width: 60%;
			max-height: 80%;
			border-radius: 14px;
		}
		paper-dialog {
			border-radius: 14px;
			box-shadow: var(--app-shadow-lg);
			overflow: hidden;
		}
		paper-dialog app-toolbar {
			margin-top: 0;
			color: #fff;
			background: var(--app-gradient-header);
		}
		paper-dialog > *:first-child {
			margin-top: 0;
		}
		paper-dialog iron-collapse {
			--paper-input-container-underline: {
				display: none;
			};
		}
		paper-dialog iron-collapse > div hr {
			border-top: 1px solid var(--app-accent-color);
			opacity: 0.35;
		}
		paper-dialog iron-collapse > div:first-child hr {
			display: none;
		}

		dt {
			float: left;
			clear: left;
			width: 20ch;
			text-align: right;
			font-weight: 600;
			color: var(--app-text-secondary);
		}
		dt::after {
			content: ":";
			margin: 0 6px;
			color: var(--app-text-muted);
		}
		dd {
			margin: 0 0 0 22ch;
			color: var(--app-text-primary);
		}

		table.details {
			border-collapse: separate;
			border-spacing: 0;
			border: 1px solid var(--app-border-medium);
			border-radius: 10px;
			overflow: hidden;
			background: var(--app-bg-card);
			box-shadow: var(--app-shadow-sm);
		}
		table.details th {
			border: none;
			border-bottom: 1px solid var(--app-border-medium);
			border-right: 1px solid var(--app-border-subtle);
			padding: 10px 16px;
			background: linear-gradient(180deg,
				rgba(15, 39, 68, 0.03),
				rgba(15, 39, 68, 0.01));
			color: var(--app-text-primary);
			font-weight: 600;
			text-align: left;
		}
		table.details th:last-child { border-right: none; }
		table.details td {
			border: none;
			border-top: 1px solid var(--app-border-subtle);
			border-right: 1px solid var(--app-border-subtle);
			padding: 9px 16px;
			color: var(--app-text-primary);
		}
		table.details td:last-child { border-right: none; }

		table.det {
			margin-left: auto;
			margin-right: auto;
		}
		table.det tr td {
			width: 400px;
			word-wrap: break-word;
		}
		table.det tr td {
			display: inline-block;
			margin-top: 2px;
		}

		.yellow-button {
			text-transform: none;
			color: var(--app-warn-color);
		}
		.add-button {
			right: 24px;
			position: fixed;
			bottom: 28px;
			z-index: 100;
		}
		.submit-button {
			background: var(--app-accent-color);
			color: #fff;
			text-transform: none;
			font-weight: 600;
			border-radius: 10px;
			padding: 8px 18px;
			box-shadow: 0 4px 10px rgba(59, 130, 246, 0.35);
			transition: background-color 120ms ease, transform 120ms ease,
				box-shadow 120ms ease;
		}
		.submit-button:hover {
			background: var(--app-accent-hover);
			box-shadow: 0 6px 14px rgba(59, 130, 246, 0.42);
			transform: translateY(-1px);
		}
		.add-icon-button {
			color: #fff;
		}
		.update-button {
			background: var(--app-accent-color);
			color: #fff;
			text-transform: none;
			font-weight: 600;
			border-radius: 10px;
			padding: 8px 18px;
			box-shadow: 0 4px 10px rgba(59, 130, 246, 0.32);
			transition: background-color 120ms ease;
		}
		.update-button:hover {
			background: var(--app-accent-hover);
		}
		.cancel-button {
			color: var(--app-text-secondary);
			text-transform: none;
			font-weight: 500;
			border-radius: 10px;
		}
		.cancel-button:hover {
			background: rgba(148, 163, 184, 0.12);
		}
		.delete-button {
			background: var(--app-danger-color);
			color: #fff;
			text-transform: none;
			font-weight: 600;
			border-radius: 10px;
			padding: 8px 18px;
			box-shadow: 0 4px 10px rgba(239, 68, 68, 0.32);
			transition: background-color 120ms ease, filter 120ms ease;
		}
		.delete-button:hover {
			filter: brightness(1.05);
		}

		paper-progress {
			display: block;
			width: 100%;
			margin: 0;
			padding: 0;
			height: 3px;
			--paper-progress-active-color: linear-gradient(90deg,
				var(--app-accent-color), var(--app-warn-color));
			--paper-progress-container-color: transparent;
		}

		vaadin-grid {
			height: calc(100vh - 72px);
			font-size: 0.9rem;
			border-radius: 14px;
			overflow: hidden;
			box-shadow: var(--app-shadow-sm);
			background: var(--app-bg-card);
			backdrop-filter: saturate(140%) blur(6px);
			-webkit-backdrop-filter: saturate(140%) blur(6px);
			border: 1px solid var(--app-border-medium);
		}

		vaadin-grid input {
			font-size: 0.88rem;
			border-style: none;
			background: rgba(245, 158, 11, 0.12);
			color: var(--app-text-primary);
			border-radius: 8px;
			padding: 6px 10px;
			max-width: 150px;
		}
		vaadin-grid input::placeholder {
			color: var(--app-text-muted);
			font-size: 0.84rem;
			font-weight: 500;
		}
		vaadin-grid .grouptitle {
			text-align: center;
			border-bottom-style: solid;
			border-color: var(--app-accent-color);
		}

		[part~="header-cell"] {
			background: linear-gradient(180deg, #0b2040 0%, #133265 100%);
			color: #e2e8f0;
			font-size: 0.82rem;
			font-weight: 600;
			letter-spacing: 0.02em;
			text-transform: uppercase;
			border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		}

		[part~="cell"] {
			min-height: 36px;
			padding-top: 4px;
			padding-bottom: 4px;
			color: var(--app-text-primary);
		}

		[part~="row"]:hover [part~="body-cell"] {
			background: rgba(59, 130, 246, 0.05);
		}

		[part~="row"][odd] [part~="body-cell"] {
			background: rgba(15, 39, 68, 0.015);
		}

		[part~="body-cell"].expired {
			background-color: rgba(239, 68, 68, 0.10) !important;
		}
		[part~="body-cell"].terminal {
			background-color: rgba(239, 68, 68, 0.10) !important;
		}
		[part~="body-cell"].correctable {
			background-color: rgba(245, 158, 11, 0.12) !important;
		}

		div.flowRow {
			display: flex;
			gap: 8px;
		}
		div.flowRow > paper-input {
			flex-grow: 1;
		}

		vaadin-grid-cell-content > div.buttons > paper-button {
			font-size: 0.72rem;
			padding: 4px 10px;
			border-radius: 8px;
			font-weight: 600;
			margin: 0 2px;
		}

		[part~='footer-cell'] {
			text-align: right;
			color: var(--app-text-secondary);
			font-weight: 600;
			border-top: 1px solid var(--app-border-medium);
			background: rgba(15, 39, 68, 0.02);
		}

		paper-fab {
			background: linear-gradient(135deg,
				var(--app-accent-color) 0%,
				var(--app-accent-hover) 100%);
			color: #fff;
			box-shadow: 0 10px 20px -5px rgba(59, 130, 246, 0.55),
									0 4px 8px -2px rgba(15, 39, 68, 0.20);
			transition: transform 140ms ease, box-shadow 140ms ease, filter 140ms ease;
		}
		paper-fab:hover {
			transform: translateY(-2px) scale(1.03);
			filter: brightness(1.05);
			box-shadow: 0 14px 28px -6px rgba(59, 130, 246, 0.60),
									0 6px 10px -3px rgba(15, 39, 68, 0.25);
		}

		paper-checkbox {
			--paper-checkbox-checked-color: var(--app-accent-color);
			--paper-checkbox-checkmark-color: #fff;
			padding-right: 1em;
		}

		.generate {
			display: inline-block;
			width: 8em;
		}
		.passwordless {
			width: 8em;
		}
		.trusted {
			display: block;
			padding-bottom: 5px;
			padding-block-start: 5px;
		}
		.secret {
			display: inline-block;
		}
		.generated {
			padding: 10px;
			overflow: auto;
		}
		.close {
			background: var(--app-accent-color);
			color: #fff;
			float: right;
			width: 5em;
			border-radius: 8px;
			text-transform: none;
			font-weight: 600;
		}
		paper-item-body {
			padding-left: 80px;
			--paper-item-body-secondary: {
				font-weight: 600;
				color: var(--app-text-primary);
			}
		}

		sig-dashboard {
			display: flex;
			flex-wrap: wrap;
			flex-direction: row;
			align-items: flex-start;
			align-content: flex-start;
			gap: 16px;
			padding: 16px;
			margin: 0;
			background: var(--app-bg-page);
			min-height: calc(100vh - 60px);
		}

		paper-card {
			--paper-card: {
				border-radius: 14px;
				background: var(--app-bg-card);
				border: 1px solid var(--app-border-medium);
				backdrop-filter: saturate(150%) blur(10px);
				-webkit-backdrop-filter: saturate(150%) blur(10px);
				box-shadow: var(--app-shadow-sm);
				transition: box-shadow 200ms ease, transform 200ms ease,
					border-color 200ms ease;
			};
			--paper-card-header: {
				padding: 14px 18px 8px;
			};
			--paper-card-header-text: {
				font-weight: 600;
				font-size: 0.95rem;
				color: var(--app-text-primary);
				letter-spacing: 0.01em;
			};
			--paper-card-content: {
				padding: 10px 18px 14px;
			};
			--paper-card-actions: {
				padding: 4px 12px 12px;
				border-top: 1px solid var(--app-border-subtle);
			};
		}
		paper-card:hover {
			box-shadow: var(--app-shadow-md);
			transform: translateY(-1px);
		}

		paper-card .card-actions {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 2px;
		}

		paper-icon-button.hide-button {
			float: right;
			color: var(--app-text-muted);
			border-radius: 8px;
		}
		paper-icon-button.hide-button:hover {
			background: rgba(239, 68, 68, 0.10);
			color: var(--app-danger-color);
		}

		#schedCard {
			flex-direction: row;
			flex: 1 1 100%;
			order: 1;
		}
		#schedCard div.card-content svg {
			width: 100%;
		}
		#diaCard {
			flex-direction: row;
			flex: 1 1 100%;
			order: 2;
		}
		#diaCard div.card-content svg {
			width: 100%;
		}
		#subsCard {
			flex-direction: row;
			flex: 1 1 calc(50% - 16px);
			min-width: 420px;
			order: 3;
		}
		#creditCard {
			flex-direction: row;
			flex: 1 1 calc(50% - 16px);
			min-width: 420px;
			order: 4;
		}
		#staCard {
			flex-direction: row;
			flex: 1 1 calc(33.3% - 16px);
			min-width: 340px;
			order: 5;
		}
		#nrfCard {
			flex-direction: row;
			flex: 1 1 calc(33.3% - 16px);
			min-width: 340px;
			order: 6;
		}
		#upCard {
			flex-direction: row;
			flex: 1 1 calc(33.3% - 16px);
			min-width: 340px;
			order: 7;
		}

		paper-input {
			--paper-input-container-color: var(--app-text-muted);
			--paper-input-container-focus-color: var(--app-accent-color);
			--paper-input-container-input-color: var(--app-text-primary);
			--paper-input-container-disabled: var(--app-text-muted);
		}

		paper-item {
			border-radius: 8px;
			margin: 1px 4px;
		}
		paper-item:hover {
			background: rgba(59, 130, 246, 0.08);
		}
		paper-icon-item {
			border-radius: 10px;
		}
		paper-icon-item:hover {
			background: rgba(59, 130, 246, 0.06);
		}

		paper-listbox {
			padding: 6px 4px;
			border-radius: 10px;
		}
		paper-dropdown-menu {
			--paper-input-container-color: var(--app-text-muted);
			--paper-input-container-focus-color: var(--app-accent-color);
		}

		@media (max-width: 900px) {
			#subsCard, #creditCard,
			#staCard, #nrfCard, #upCard {
				flex: 1 1 100%;
				min-width: 0;
			}
		}

		@media (prefers-color-scheme: dark) {
			.drawer-list a.iron-selected {
				box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.25);
			}
			paper-card .card-actions {
				border-top: 1px solid var(--app-border-subtle);
			}
			.drawer-list a:hover {
				background: rgba(96, 165, 250, 0.10);
			}
			app-header {
				box-shadow: 0 2px 12px rgba(0, 0, 0, 0.6);
			}
			[part~="row"]:hover [part~="body-cell"] {
				background: rgba(96, 165, 250, 0.06);
			}
			[part~="row"][odd] [part~="body-cell"] {
				background: rgba(148, 163, 184, 0.03);
			}
		}
	</style>
</template>`;

styleElement.register('style-element');
