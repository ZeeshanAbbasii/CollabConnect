import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import './DocumentsPage.css';

import DocEditor from '../../components/Document/DocEditor';
import {
  addCollaborator,
  createDoc,
  deleteDoc,
  fetchDocs,
  fetchDoc,
  setActiveDoc,
} from '../../store/docSlice';
import { showToast } from '../../store/notificationSlice';

export default function DocumentsPage() {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.auth.user);
  const { documents, activeDoc } = useSelector((s) => s.docs);

  const [collabEmail, setCollabEmail] = useState('');

  useEffect(() => {
    dispatch(fetchDocs());
  }, [dispatch]);

  const open = async (docId) => {
    const action = await dispatch(fetchDoc(docId));
    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(setActiveDoc(action.payload.document));
    }
  };

  const onNew = async () => {
    const action = await dispatch(createDoc({ title: 'Untitled Document' }));
    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(showToast({ variant: 'success', title: 'Document created', message: 'Opened editor' }));
    }
  };

  const onDelete = async (doc) => {
    const ok = window.confirm('Delete this document?');
    if (!ok) return;

    const action = await dispatch(deleteDoc(doc._id));
    if (action.meta.requestStatus === 'fulfilled') {
      dispatch(showToast({ variant: 'success', title: 'Deleted', message: 'Document removed' }));
    }
  };

  const canDelete = (doc) => doc.ownerId?._id === me?._id || doc.ownerId === me?._id;

  const selected = useMemo(() => activeDoc?._id, [activeDoc]);

  const onAddCollaborator = async () => {
    if (!activeDoc?._id) return;
    const email = collabEmail.trim();
    if (!email) return;

    const action = await dispatch(addCollaborator({ id: activeDoc._id, email }));
    if (action.meta.requestStatus === 'fulfilled') {
      setCollabEmail('');
      dispatch(showToast({ variant: 'success', title: 'Collaborator added', message: email }));
    } else {
      dispatch(showToast({ variant: 'error', title: 'Failed', message: action.error.message }));
    }
  };

  return (
    <div className="docsPage">
      <aside className="docsSide surface">
        <div className="docsSideTop">
          <div>
            <div className="docsTitle">Documents</div>
            <div className="docsSub">Owned or shared with you</div>
          </div>
          <button className="btn" type="button" onClick={onNew}>
            New Document
          </button>
        </div>

        <div className="docsGrid">
          {documents.map((d) => (
            <div key={d._id} className={selected === d._id ? 'docCard surface active' : 'docCard surface'}>
              <button type="button" className="docOpen" onClick={() => open(d._id)}>
                <div className="docName">{d.title}</div>
                <div className="docMeta">
                  <span>Updated: {new Date(d.lastUpdated).toLocaleString()}</span>
                  <span>
                    Collaborators: {Array.isArray(d.collaborators) ? d.collaborators.length : 0}
                  </span>
                </div>
              </button>

              <div className="docActions">
                {canDelete(d) ? (
                  <button className="mini danger" type="button" onClick={() => onDelete(d)}>
                    Delete
                  </button>
                ) : (
                  <span className="mini muted">Shared</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {activeDoc ? (
          <div className="collab surface">
            <div className="collabTitle">Add collaborator</div>
            <div className="collabRow">
              <input
                className="input"
                placeholder="email@example.com"
                value={collabEmail}
                onChange={(e) => setCollabEmail(e.target.value)}
              />
              <button className="btn secondary" type="button" onClick={onAddCollaborator}>
                Add
              </button>
            </div>
          </div>
        ) : null}
      </aside>

      <div className="docsMain">
        {activeDoc ? (
          <DocEditor />
        ) : (
          <div className="empty surface">
            <div className="emptyTitle">Select a document</div>
            <div className="emptySub">Create a new document or open an existing one.</div>
          </div>
        )}
      </div>
    </div>
  );
}
