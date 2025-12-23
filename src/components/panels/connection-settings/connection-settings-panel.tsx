import { Alert, Button, Divider, Flex, Input, Space } from 'antd';
import { CloudServerOutlined, SaveFilled } from '@ant-design/icons';
import { JSX, useState } from 'react';
import { ConnectionSettings } from '@/models/connection-settings';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Toggle } from '@/components/controls/toggle/toggle';
import { Utils } from '@/utils/utils';
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

interface Props {
	connectionSettings: ConnectionSettings;
	setConnectionSettings: (settings: ConnectionSettings) => void;
	showReload?: boolean;
}

export const ConnectionSettingsPanel = (props: Props) => {
	const [ connectionSettings, setConnectionSettings ] = useState<ConnectionSettings>(Utils.copy(props.connectionSettings));
	const [ connectionSettingsChanged, setConnectionSettingsChanged ] = useState<boolean>(false);
	const [ testingWarehouseConnection, setTestingWarehouseConnection ] = useState<boolean>(false);
	const [ testStatusAlert, setTestStatusAlert ] = useState<JSX.Element | null>(null);
	const [ reloadNeeded, setReloadNeeded ] = useState<boolean>(false);

	const showReload = props.showReload ?? false;

	const setUseWarehouse = (value: boolean) => {
		const copy = Utils.copy(connectionSettings);
		copy.useWarehouse = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setWarehouseUrl = (value: string) => {
		const copy = Utils.copy(connectionSettings);
		copy.warehouseHost = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setWarehouseToken = (value: string) => {
		const copy = Utils.copy(connectionSettings);
		copy.warehouseToken = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setUseSupabase = (value: boolean) => {
		const copy = Utils.copy(connectionSettings);
		copy.useSupabase = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setSupabaseUrl = (value: string) => {
		const copy = Utils.copy(connectionSettings);
		copy.supabaseUrl = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setSupabaseKey = (value: string) => {
		const copy = Utils.copy(connectionSettings);
		copy.supabaseKey = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const showTestConnectionError = (err: any) => {
		console.error('Error connecting to Warehouse', err);
		if (err.response) {
			const code = err.response.status;
			const msg = err.response.data.message ?? err.response.data;
			setTestStatusAlert(<Alert title={`${code} Error: ${msg}`} type='error' showIcon closable />);
		} else {
			setTestStatusAlert(<Alert title={`Unable to connect to warehouse: ${err.message}`} type='error' showIcon closable />);
		}
	};

	const testWarehouseConnection = () => {
		setTestingWarehouseConnection(true);
		axios.defaults.xsrfCookieName = 'csrf_access_token';
		axios.defaults.xsrfHeaderName = 'X-CSRF-TOKEN';
		const healthUrl = `${connectionSettings.warehouseHost}/healthz`;
		const connectUrl = `${connectionSettings.warehouseHost}/connect`;
		axios.get(healthUrl)
			.then(response => {
				const version = response.data.version;
				const maj = parseInt(version.split('.')[0]);
				const method = maj > 0 ? 'post' : 'get';
				axios.request({
					url: connectUrl,
					method: method,
					headers: { Authorization: `Bearer ${connectionSettings.warehouseToken}` },
					withCredentials: true,
					withXSRFToken: true
				}).then(() => {
					setTestStatusAlert(<Alert title={`Success! (v${version})`} type='success' showIcon closable />);
				}).catch(showTestConnectionError);
			}).catch(showTestConnectionError)
			.finally(() => {
				setTestingWarehouseConnection(false);
				setTimeout(() => {
					setTestStatusAlert(null);
				}, 10000);
			});
	};

	const testSupabaseConnection = async () => {
		setTestingWarehouseConnection(true);
		try {
			const supabase = createClient(connectionSettings.supabaseUrl, connectionSettings.supabaseKey);
			// Try to list tables or check health in some way.
			// Since we might not know the tables, just checking if we can initialize client and maybe make a dummy query?
			// But createClient doesn't validate connection immediately.
			// Let's try to query 'data' table, or just a dummy query.
			const { error } = await supabase.from('data').select('count', { count: 'exact', head: true });

			if (error) {
				throw error;
			}

			setTestStatusAlert(<Alert title='Success!' type='success' showIcon closable />);
		} catch (error) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const err = error as any;
			setTestStatusAlert(<Alert title={`Unable to connect to Supabase: ${err.message}`} type='error' showIcon closable />);
		} finally {
			setTestingWarehouseConnection(false);
			setTimeout(() => {
				setTestStatusAlert(null);
			}, 10000);
		}
	};

	const saveWarehouseSettings = () => {
		props.setConnectionSettings(connectionSettings);
		setConnectionSettingsChanged(false);
		setReloadNeeded(true);
	};

	return (
		<Space orientation='vertical' style={{ width: '100%' }}>
			<Toggle
				label='Connect with Forge Steel Warehouse'
				value={connectionSettings.useWarehouse}
				onChange={setUseWarehouse}
			/>
			{
				connectionSettings.useWarehouse ?
					<>
						<HeaderText>Warehouse Host</HeaderText>
						<Input
							placeholder='Warehouse Host'
							allowClear={true}
							value={connectionSettings.warehouseHost}
							onChange={e => setWarehouseUrl(e.target.value)}
						/>
						<HeaderText>API Token</HeaderText>
						<Input.Password
							placeholder='Warehouse API Token'
							value={connectionSettings.warehouseToken}
							onChange={e => setWarehouseToken(e.target.value)}
						/>
						<Flex gap='small' justify='flex-end' wrap>
							<Button
								variant='solid'
								loading={testingWarehouseConnection}
								icon={<CloudServerOutlined />}
								onClick={testWarehouseConnection}
							>
								Test Connection
							</Button>
						</Flex>
					</>
					: null
			}
			<Divider />
			<Toggle
				label='Connect with Supabase'
				value={connectionSettings.useSupabase}
				onChange={setUseSupabase}
			/>
			{
				connectionSettings.useSupabase ?
					<>
						<HeaderText>Supabase URL</HeaderText>
						<Input
							placeholder='Supabase URL'
							allowClear={true}
							value={connectionSettings.supabaseUrl}
							onChange={e => setSupabaseUrl(e.target.value)}
						/>
						<HeaderText>Supabase Key</HeaderText>
						<Input.Password
							placeholder='Supabase Key'
							value={connectionSettings.supabaseKey}
							onChange={e => setSupabaseKey(e.target.value)}
						/>
						<Flex gap='small' justify='flex-end' wrap>
							<Button
								variant='solid'
								loading={testingWarehouseConnection}
								icon={<CloudServerOutlined />}
								onClick={testSupabaseConnection}
							>
								Test Connection
							</Button>
						</Flex>
					</>
					: null
			}
			<Flex gap='small' justify='flex-end' wrap>
				<Button
					color='primary'
					variant='solid'
					icon={<SaveFilled />}
					onClick={saveWarehouseSettings}
					disabled={!connectionSettingsChanged}
				>
					Save
				</Button>
			</Flex>
			{testStatusAlert}
			{
				reloadNeeded && showReload ?
					<Alert
						title='Reload Forge Steel to use new settings'
						type='info'
						showIcon
						action={
							<Button size='small' type='primary' onClick={() => location.reload()}>
								Reload
							</Button>
						}
					/>
					: null
			}
		</Space>
	);
};
