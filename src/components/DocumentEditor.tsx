import { useState, useEffect } from 'react';
import CodeEditor from './Editor';
import { documentService, startAutoSync, stopAutoSync } from '../services/documentService';

export default function DocumentEditor() {
	const [docId, setDocId] = useState<number | null>(null);
	const [initialContent, setInitialContent] = useState('');
	const [pendingChanges, setPendingChanges] = useState(0);
	const [isOnline, setIsOnline] = useState(navigator.onLine);

	useEffect(() => {
		// Create a sample document on component mount
		const initDocument = async () => {
			try {
				const id = await documentService.createDocument(
					'Sample Document',
					'// Welcome to the editor\nconsole.log("Hello World");'
				);
				setDocId(id);
				setInitialContent('// Welcome to the editor\nconsole.log("Hello World");');
				
				// Start auto-sync
				startAutoSync(id);
			} catch (error) {
				console.error('Failed to create document:', error);
			}
		};

		initDocument();

		// Online/offline detection
		const handleOnline = () => setIsOnline(true);
		const handleOffline = () => setIsOnline(false);
		
		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', handleOffline);

		return () => {
			stopAutoSync();
			window.removeEventListener('online', handleOnline);
			window.removeEventListener('offline', handleOffline);
		};
	}, []);

	const handleSync = async () => {
		if (!docId) return;

		try {
			const result = await documentService.syncWithBackend(docId);
			if (result.success) {
				console.log(`Synced ${result.syncedCount} changes`);
			} else {
				console.log('Sync failed - changes saved locally');
			}
			updatePendingCount();
		} catch (error) {
			console.error('Sync failed:', error);
		}
	};

	const updatePendingCount = async () => {
		if (!docId) return;
		const count = await documentService.getPendingChangesCount(docId);
		setPendingChanges(count);
	};

	if (!docId) {
		return <div>Loading...</div>;
	}

	return (
		<div>
			<h2>Document Editor with Versioning</h2>
			<div style={{ marginBottom: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
				<button onClick={handleSync}>
					Sync Changes
				</button>
				<button onClick={updatePendingCount}>
					Refresh Count
				</button>
				<span style={{ 
					color: isOnline ? 'green' : 'red',
					fontWeight: 'bold'
				}}>
					{isOnline ? '🟢 Online' : '🔴 Offline'}
				</span>
				<span>
					Pending: {pendingChanges} changes
				</span>
			</div>
			<CodeEditor 
				docId={docId}
				initialValue={initialContent}
			/>
		</div>
	);
}