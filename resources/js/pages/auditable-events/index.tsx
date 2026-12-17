import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { AuditableEventResponse } from '@/pages/auditable-events/auditable-event';
import { dashboard } from '@/routes';
import { index } from '@/routes/api/auditable-events';
import auditableEvents from "@/routes/auditable-events";

export default function AuditableEvents() {
    const [events, setEvents] = useState<AuditableEventResponse[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchEvents(): Promise<void> {
            try {
                const response = await fetch(index.url(), {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });

                if (!response.ok) {
                    setError('Events could not be loaded. Please try again.');

                    return;
                }

                // The endpoint returns a plain array, not `{ data: [...] }`.
                const body: AuditableEventResponse[] = await response.json();
                setEvents(body);
            } catch {
                if (!controller.signal.aborted) {
                    setError(
                        'Could not reach the server. Check your connection and try again.',
                    );
                }
            }
        }

        void fetchEvents();

        return () => controller.abort();
    }, []);

    return (
        <>
            <Head title="Events" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <h1 className="text-2xl font-semibold">Events</h1>

                <Alert variant="default">
                    <AlertDescription>Currently, events are only created when patients are viewed, created, and updated, as a proof-of-concept.</AlertDescription>
                </Alert>

                {error && (
                    <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Patient ID</TableHead>
                            <TableHead>User ID</TableHead>
                            <TableHead>When</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody aria-busy={events === null && !error}>
                        {events === null ? (
                            <TableRow>
                                <TableCell colSpan={5}>
                                    {error ? 'No events to show.' : 'Loading…'}
                                </TableCell>
                            </TableRow>
                        ) : events.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5}>
                                    No events yet.
                                </TableCell>
                            </TableRow>
                        ) : (
                            events.reverse().map((event) => (
                                <TableRow key={event.id}>
                                    <TableCell>{event.id}</TableCell>
                                    <TableCell>{event.type}</TableCell>
                                    <TableCell>{event.patient_id}</TableCell>
                                    <TableCell>{event.user_id}</TableCell>
                                    <TableCell>
                                        {new Date(
                                            event.created_at,
                                        ).toLocaleString()}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}

AuditableEvents.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Events',
            href: auditableEvents.index(),
        },
    ],
};
