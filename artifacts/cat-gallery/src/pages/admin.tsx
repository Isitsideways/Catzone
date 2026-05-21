import { 
  useListPendingUsers, 
  useApproveUser, 
  useRejectUser, 
  getListPendingUsersQueryKey,
  useListPhotos,
  useDeletePhoto,
  getListPhotosQueryKey,
  useCreatePhoto,
  useGetGalleryStats,
  getGetGalleryStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: pendingUsers, isLoading: isLoadingUsers } = useListPendingUsers();
  const { data: photos, isLoading: isLoadingPhotos } = useListPhotos();
  const { data: stats } = useGetGalleryStats();
  
  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();
  const deletePhoto = useDeletePhoto();
  const createPhoto = useCreatePhoto();

  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const [newPhoto, setNewPhoto] = useState({ title: "", imageUrl: "", description: "" });

  const handleApprove = (id: number) => {
    approveUser.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "User approved" });
        queryClient.invalidateQueries({ queryKey: getListPendingUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectUser.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "User rejected" });
        queryClient.invalidateQueries({ queryKey: getListPendingUsersQueryKey() });
      }
    });
  };

  const handleDeletePhoto = (id: number) => {
    if (confirm("Are you sure you want to delete this photo?")) {
      deletePhoto.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Photo deleted" });
          queryClient.invalidateQueries({ queryKey: getListPhotosQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
        }
      });
    }
  };

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    createPhoto.mutate({ data: newPhoto }, {
      onSuccess: () => {
        toast({ title: "Photo added successfully" });
        setIsAddPhotoOpen(false);
        setNewPhoto({ title: "", imageUrl: "", description: "" });
        queryClient.invalidateQueries({ queryKey: getListPhotosQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-6 py-12">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h1 className="font-serif text-4xl text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground font-sans">Manage users and gallery content.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Photos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalPhotos}</p>
            </CardContent>
          </Card>
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Approved Friends</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalApprovedUsers}</p>
            </CardContent>
          </Card>
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Pending Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalPendingUsers}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="mb-8 p-1 bg-muted/50 rounded-lg">
          <TabsTrigger value="users" className="font-sans font-medium text-base px-6 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm">Pending Users</TabsTrigger>
          <TabsTrigger value="photos" className="font-sans font-medium text-base px-6 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm">Manage Photos</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="focus-visible:outline-none border-none p-0">
          {isLoadingUsers ? (
            <div className="space-y-4">
              {[1, 2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl"></div>)}
            </div>
          ) : pendingUsers && pendingUsers.length > 0 ? (
            <div className="grid gap-4">
              {pendingUsers.map(user => (
                <div key={user.id} className="flex items-center justify-between p-6 bg-card rounded-xl border border-card-border shadow-sm">
                  <div>
                    <h3 className="font-serif text-xl text-foreground">{user.name || "Unknown"}</h3>
                    <p className="text-muted-foreground text-sm">{user.email}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button 
                      variant="outline" 
                      onClick={() => handleReject(user.id)}
                      disabled={rejectUser.isPending || approveUser.isPending}
                      className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      data-testid={`button-reject-${user.id}`}
                    >
                      Reject
                    </Button>
                    <Button 
                      onClick={() => handleApprove(user.id)}
                      disabled={rejectUser.isPending || approveUser.isPending}
                      data-testid={`button-approve-${user.id}`}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-card rounded-xl border border-card-border">
              <p className="font-serif text-xl text-muted-foreground">No pending users right now.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="photos" className="focus-visible:outline-none border-none p-0">
          <div className="mb-6 flex justify-end">
            <Dialog open={isAddPhotoOpen} onOpenChange={setIsAddPhotoOpen}>
              <DialogTrigger asChild>
                <Button className="font-sans" data-testid="button-add-photo">Add New Photo</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-2xl">Add a Photo</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddPhoto} className="space-y-6 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" required value={newPhoto.title} onChange={e => setNewPhoto({...newPhoto, title: e.target.value})} data-testid="input-photo-title" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="imageUrl">Image URL</Label>
                    <Input id="imageUrl" required type="url" value={newPhoto.imageUrl} onChange={e => setNewPhoto({...newPhoto, imageUrl: e.target.value})} data-testid="input-photo-url" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (optional)</Label>
                    <Textarea id="description" value={newPhoto.description} onChange={e => setNewPhoto({...newPhoto, description: e.target.value})} data-testid="input-photo-desc" />
                  </div>
                  <Button type="submit" className="w-full" disabled={createPhoto.isPending} data-testid="button-submit-photo">
                    {createPhoto.isPending ? "Adding..." : "Add to Gallery"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {isLoadingPhotos ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="aspect-square bg-muted animate-pulse rounded-xl"></div>)}
            </div>
          ) : photos && photos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {photos.map(photo => (
                <div key={photo.id} className="group relative aspect-square rounded-xl overflow-hidden shadow-sm bg-card border border-card-border" data-testid={`admin-photo-${photo.id}`}>
                  <img src={photo.imageUrl} alt={photo.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                    <div className="text-white">
                      <h4 className="font-serif text-lg truncate">{photo.title}</h4>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="w-full"
                      onClick={() => handleDeletePhoto(photo.id)}
                      disabled={deletePhoto.isPending}
                      data-testid={`button-delete-${photo.id}`}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-card rounded-xl border border-card-border">
              <p className="font-serif text-xl text-muted-foreground">No photos yet.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}